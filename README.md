# Lume — Finanza

Dashboard privata di simulazione per azioni, ETF, valute, indici e benchmark obbligazionari.

## Pubblicazione su Cloudflare

La versione Cloudflare esegue sia la pagina sia le API (`/api/*`) direttamente in un Worker: non dipende da un computer acceso. Account, sessioni, portafogli, ordini e snapshot vengono salvati in D1. Yahoo Finance è la fonte principale per prezzi, storico e notizie; i provider con chiave configurata vengono usati solo quando Yahoo Finance risulta indisponibile.

Il database D1 `finanza-db` è associato in `wrangler.jsonc`: `database_name` contiene il nome leggibile e `database_id` il suo UUID. Se crei un nuovo database Cloudflare, aggiorna entrambi i campi con i valori restituiti da `npx wrangler d1 create` (o da `npx wrangler d1 list`). Il nome e l'UUID sono campi distinti: un errore `10021` indica che `database_id` manca o non corrisponde a una D1 del tuo account.

Nel progetto Git collegato a Cloudflare, imposta il **Deploy command** in Workers Builds così, per applicare prima le tabelle e poi pubblicare il codice ad ogni deploy:

```sh
npx wrangler d1 migrations apply finanza-db --remote && npx wrangler deploy
```

Oppure, da terminale, dopo aver aggiornato l'ID puoi applicare lo schema e pubblicare il Worker:

```powershell
npx wrangler d1 migrations apply finanza-db --remote
npx wrangler deploy
```

Le chiavi finanziarie vanno salvate come **Worker Secrets** (Dashboard Cloudflare → Worker `finanza` → Settings → Variables and Secrets), oppure impostate con `npx wrangler secret put TWELVE_DATA_API_KEY`, ripetendo il comando per `FINNHUB_API_KEY`, `FMP_API_KEY` e `ALPHA_VANTAGE_API_KEY`. Imposta `MARKET_DATA_PROVIDER_ORDER` e `SIMULATION_FEE_RATE` tra le variabili del Worker se vuoi cambiare priorità delle fonti o commissioni. Non inserire chiavi nel codice o negli asset del sito.

La migrazione crea le tabelle per utenti, sessioni, portafoglio virtuale, posizioni, operazioni e snapshot. La cache delle quotazioni viene creata automaticamente al primo utilizzo. Le simulazioni hanno 25.000 € iniziali per impostazione predefinita; il portafoglio multi-asset ha un saldo separato di 100.000 €. Il Worker aggiorna il paniere prezzi ogni 15 minuti. Per controllare la pubblicazione, apri `https://finanza.cristopher-facchinelli.workers.dev/api/health`: deve rispondere con JSON e `status: "ok"`. Se risponde indicando che D1 non è associato, il binding o il `database_id` non è ancora impostato.

## Avvio locale (sviluppo)

Per provare il backend Node originale in locale, installa Node.js, apri un terminale in questa cartella e avvia:

```powershell
npm start
```

Apri <http://localhost:3000>. Questo processo è limitato al PC e serve solo allo sviluppo locale; il sito pubblicato su Cloudflare non dipende dal PC.

## Account e simulazioni

Gli account si registrano dalla schermata iniziale. Nel Worker le password sono protette con PBKDF2 e le sessioni usano cookie `HttpOnly`, `Secure` e `SameSite=Strict`; account e simulazioni persistono in D1. Ogni account può creare fino a 20 simulazioni, ciascuna con valuta, capitale virtuale, posizioni, watchlist e cronologia separati. Le sessioni scadono dopo 7 giorni.

Compra e vendi sono operazioni esclusivamente virtuali. Il prezzo viene recuperato automaticamente dal server al momento dell’ordine; se Yahoo e tutte le fonti supplementari sono indisponibili o il dato è scaduto, l’ordine non viene eseguito. Il server controlla fondi, quantità e valuta e salva l’operazione.

## Mercati e quotazioni

Il catalogo locale contiene 811 strumenti: componenti S&P 500, molti ETF USA ed europei, una selezione di azioni FTSE MIB e delle principali borse europee, indici globali e Bitcoin, Ethereum e Solana. L’elenco S&P 500 è uno snapshot locale aggiornato a novembre 2026, derivato da [yfiua/index-constituents](https://github.com/yfiua/index-constituents/tree/main/docs/2026/11). Il paniere non dipende dai cataloghi API, quindi resta disponibile anche quando le chiavi mancano o raggiungono il limite. I simboli vengono deduplicati e le categorie includono schede separate per azioni, ETF, obbligazioni, indici e crypto. I grafici continuano a usare i widget TradingView.

Le quotazioni usano la libreria Node `yahoo-finance2` in blocchi da 100 simboli e una cache persistente D1; un job Cloudflare le aggiorna ogni 15 minuti. Ordini, cambi, storico, notizie e ricerche usano Yahoo per primo. Le API a chiave configurate vengono interrogate solo quando Yahoo risulta indisponibile. Se tutte le fonti falliscono o il prezzo disponibile è scaduto, l’ordine viene rifiutato invece di usare un prezzo simulato o vecchio. La libreria è un client comunitario non ufficiale, senza garanzia di continuità: la cadenza di aggiornamento dell’app non garantisce che ogni borsa pubblichi dati in tempo reale o con un ritardo massimo preciso. Controlla le [condizioni d’uso di Yahoo](https://legal.yahoo.com/us/en/yahoo/terms/product-atos/apitnc/index.html) prima di rendere il servizio accessibile pubblicamente.

Yahoo Finance ha la priorità. Twelve Data, Finnhub, Financial Modeling Prep (FMP) e Alpha Vantage sono fonti di backup: il Worker le consulta quando il controllo di Yahoo segnala un’indisponibilità. Sul Worker, salva le chiavi come Worker Secrets; le chiavi non vengono inviate al browser. Se tutte le fonti falliscono, gli ordini sono fermati e il portafoglio conserva l’ultimo valore salvato. Le ricerche locali usano prima il paniere incluso e interrogano le fonti di backup solo se Yahoo è indisponibile.

```powershell
# Solo per il backend Node locale: copia .env.example in .env e inserisci le chiavi
npm start
```

I piani e le licenze determinano borse, ritardi, limiti e possibilità di mostrare i dati; verifica le condizioni del provider prima dell’uso. Alpha Vantage può restituire prezzi a fine giornata; FMP applica limiti al piano gratuito. Il catalogo preimpostato e Yahoo non richiedono le chiavi API degli altri servizi.

Il prezzo selezionato si aggiorna automaticamente ogni 15 secondi mentre la pagina è attiva. Quando compri o vendi, il server recupera il prezzo aggiornato o la quotazione verificata in cache e la salva nell’operazione. Il campo prezzo nell’ordine è bloccato per evitare inserimenti manuali.

## Backend multi-asset e API

Il Worker Cloudflare usa D1 per la persistenza; le chiamate ai provider di backup sono eseguite con `fetch`, retry e cache lato Worker. Le chiavi sono `TWELVE_DATA_API_KEY`, `FINNHUB_API_KEY`, `FMP_API_KEY` e `ALPHA_VANTAGE_API_KEY`; `MARKET_DATA_PROVIDER_ORDER` imposta l’ordine delle fonti di backup. Yahoo Finance è la fonte primaria gratuita e non richiede chiavi.

La watchlist di indicatori include AAPL, MSFT e NVDA (azioni), IEF, TLT e SHY (proxy Treasury), LQD e HYG (proxy corporate). Portafoglio, posizioni, ordini e snapshot sono separati per account e persistono nel database D1; il saldo iniziale è 100.000 €. Gli snapshot vengono raccolti ogni 15 minuti e tramite le API. Gli ordini simulati applicano una commissione predefinita dello 0,1%, modificabile con `SIMULATION_FEE_RATE`.

Gli endpoint dell'app richiedono una sessione. Le rotte dedicate a GitHub Actions usano invece `AGENT_SECRET` e l'account Lume indicato nel workflow:

| Metodo e percorso | Funzione |
| --- | --- |
| `GET /api/market-data` | Watchlist, prezzi, variazioni, RSI(14), SMA(20/50) e notizie; `?refresh=1` forza la raccolta. |
| `GET /api/portfolio` | Saldo, valore totale, posizioni e ordini recenti. |
| `POST /api/portfolio/trades` | Esegue un ordine: `{ "ticker":"AAPL", "action":"BUY", "quantity":1 }`. Il prezzo viene dal servizio di mercato. |
| `GET /api/portfolio/trades` | Cronologia degli ordini. |
| `GET /api/portfolio/snapshots` | Snapshot storici; `?limit=20` (massimo 100). |
| `GET /api/agent/decisions` | Contesto corrente e decisioni JSON validate del modulo segnaposto. |
| `POST /api/agent/cycle` | Raccoglie un nuovo snapshot, genera decisioni, esegue BUY/SELL simulati e registra il ciclo. |
| `GET /api/agent/context` | Endpoint server-to-server per GitHub Actions: catalogo, prezzi raccolti e portafoglio dell'account selezionato. Richiede `AGENT_SECRET`. |
| `POST /api/agent/execute` | Convalida ed esegue decisioni dell'agente esterno con prezzi recuperati dal Worker; protetto da `AGENT_SECRET` e `run_id` idempotente. |

Gli ordini accettano `asset_class` solo tra `STOCK`, `GOV_BOND` e `CORP_BOND` internamente; la classe è determinata dal ticker per gli ordini manuali. Le decisioni dell’agente contengono regime, azione, convinzione e motivazione. Il modulo deterministico non chiama modelli AI e il ciclo limita gli acquisti simulati a un piccolo importo per ticker.

Per collegare un agente esterno, applicare le migrazioni D1 e seguire [la guida GitHub Actions](docs/github-actions-agent.md). Le posizioni aperte, soprattutto quelle in perdita, vengono incluse e ordinate in testa al contesto; una vendita in perdita o un acquisto aggiuntivo sulla stessa posizione richiede un override esplicito e motivato. Questo aiuta a sottoporre le scelte a controllo, ma non può garantire l'assenza di perdite.
