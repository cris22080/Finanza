# Collegare GitHub Actions all'agente Lume

Il Worker espone un accesso dedicato per un job server-to-server. L'endpoint usa un secret condiviso e il nome dell'account Lume; non richiede cookie di sessione e non espone le credenziali finanziarie.

## Configurazione

1. Nel Worker Cloudflare `finanza`, aggiungi il Worker Secret `AGENT_SECRET` con una stringa casuale lunga. Puoi usare la dashboard oppure `npx wrangler secret put AGENT_SECRET`.
2. Nel repository GitHub, in **Settings → Secrets and variables → Actions → New repository secret**, aggiungi `LUME_AGENT_SECRET` con lo stesso valore e `GEMINI_API_KEY` con la chiave creata in Google AI Studio.
3. In **Variables → New repository variable**, aggiungi `LUME_WORKER_URL` con l'indirizzo pubblico del Worker, senza slash finale, e `LUME_AGENT_USERNAME` con il nome dell'account che possiede il portafoglio.
4. Distribuisci il Worker applicando la nuova migrazione D1. Se il comando Deploy di Cloudflare è solo `npx wrangler deploy`, impostalo su `npx wrangler d1 migrations apply finanza-db --remote && npx wrangler deploy`. Da terminale, esegui prima `npx wrangler d1 migrations apply finanza-db --remote` e poi `npx wrangler deploy`.

Non inserire il secret in un file, nel codice del workflow o nei log. GitHub Actions deve passarlo nell'header `X-Agent-Secret`.

## Flusso

1. `GET /api/agent/context` restituisce portafoglio, posizioni aperte, il catalogo completo (811 strumenti) e il market-data già raccolto dal Worker. Le posizioni aperte sono elencate prima; quelle in perdita sono marcate `OPEN_POSITION_LOSS` e ordinate dalla perdita percentuale maggiore.
2. Il job calcola o recupera gli indicatori per l'universo che vuole analizzare e invia le decisioni a `POST /api/agent/execute`.
3. Il Worker convalida ogni ticker e classe, rifiuta vendite senza una posizione aperta, riacquista i prezzi dal provider lato server e registra esecuzioni e rifiuti nello snapshot D1. La chiave `run_id` rende idempotenti le richieste ripetute con lo stesso ID.

Le API finanziarie configurate non vengono passate a GitHub: il job legge solo i dati pubblici del catalogo, mentre il Worker resta responsabile del prezzo di esecuzione e del portafoglio.

## Richiesta del contesto

```js
const headers = {
  'X-Agent-Secret': process.env.LUME_AGENT_SECRET,
  'X-Agent-Username': process.env.LUME_AGENT_USERNAME,
};

const response = await fetch(`${process.env.LUME_WORKER_URL}/api/agent/context`, { headers });
if (!response.ok) throw new Error(`Lume context: HTTP ${response.status} ${await response.text()}`);
const context = await response.json();
```

`context.universe` contiene l'universo investibile ordinato per priorità. `context.openPositions` include quantità, prezzo medio, prezzo attuale e P/L percentuale. Il campo `context.market` contiene indicatori e notizie già raccolti per la watchlist tecnica interna del Worker; il job esterno può calcolare lo storico degli altri ticker usando i simboli in `context.universe`.

## Invio delle decisioni

```js
const response = await fetch(`${process.env.LUME_WORKER_URL}/api/agent/execute`, {
  method: 'POST',
  headers: { ...headers, 'Content-Type': 'application/json' },
  body: JSON.stringify({
    run_id: process.env.GITHUB_RUN_ID,
    market_regime: 'NEUTRAL',
    decisions: [
      { ticker: 'AAPL', asset_class: 'STOCK', action: 'HOLD', conviction: 0.6, reasoning: 'Position monitored.' },
      { ticker: 'ENI.MI', asset_class: 'STOCK', action: 'SELL', conviction: 0.8, reasoning: 'Rischio di deterioramento della tesi.', risk_override: true, risk_override_reason: 'La tesi è cambiata per un deterioramento fondamentale documentato e il rischio atteso supera quello di mantenere la posizione.' }
    ]
  }),
});
if (!response.ok) throw new Error(`Lume execution: HTTP ${response.status} ${await response.text()}`);
const result = await response.json();
```

Decisioni accettate: `market_regime` tra `RISK_ON`, `RISK_OFF`, `NEUTRAL`; `action` tra `BUY`, `SELL`, `HOLD`; `conviction` tra 0 e 1; `reasoning` obbligatoria. Per titoli in catalogo, il Worker determina `asset_class` (`STOCK`, `GOV_BOND`, `CORP_BOND`) e non accetta indici, valute o materie prime come ordini di portafoglio.

Il Worker limita a 10 gli ordini per ciclo e l'esposizione su ciascun ticker al 5% del patrimonio; controlla la liquidità e la quantità in vendita. Una vendita in perdita o un acquisto aggiuntivo su una posizione in perdita richiede `risk_override: true` e `risk_override_reason` di almeno 40 caratteri. Questa verifica rende esplicita la decisione di rischio, ma nessuna regola può garantire che un investimento non subisca perdite.

## Limite attuale dei dati

Il workflow incluso in `.github/workflows/ai-agent.yml` si avvia manualmente. Al primo avvio `dry_run` è attivo: scarica lo storico Yahoo dell'intero catalogo, calcola gli indicatori e chiede a Gemini una proposta, ma non invia ordini. Dopo aver controllato il risultato in **Actions → Lume AI Agent**, puoi avviare un run manuale con `dry_run` disattivato per eseguire gli ordini simulati.

La pianificazione automatica ogni otto ore è disattivata nel file. Per abilitarla dopo le verifiche, aggiungi il blocco `schedule` commentato in fondo al workflow sotto `workflow_dispatch`: i run pianificati invieranno gli ordini simulati. Il primo run manuale resta in modalità prova per impostazione predefinita.

Il job analizza ogni simbolo e include anche quelli senza dati nella richiesta, ma si ferma senza inviare decisioni se Yahoo restituisce dati validi per meno dell'80% del paniere. Yahoo resta un'interfaccia comunitaria non ufficiale e può applicare limiti; i tentativi hanno pause e retry e i simboli senza storico vengono segnalati invece di essere ignorati.
