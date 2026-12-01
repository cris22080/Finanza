# Lume — Finanza

Dashboard privata di simulazione per azioni, ETF, valute, indici e benchmark obbligazionari.

## Pubblicazione su Cloudflare

La versione Cloudflare esegue sia la pagina sia le API (`/api/*`) direttamente in un Worker: non richiede un PC o server Windows acceso. Account, sessioni, portafogli, ordini e snapshot vengono salvati in D1. Se le chiavi dei provider non sono configurate, prezzi, indicatori e notizie simulati consentono comunque di usare l'app.

Per collegare il database una volta sola:

```powershell
npx wrangler d1 create finanza-db
```

Copia il `database_id` restituito dal comando nel campo omonimo di `wrangler.jsonc`, sostituendo `PASTE_DATABASE_ID_HERE`. Se `finanza-db` esiste già, leggi il suo ID UUID da Cloudflare Dashboard → **Storage & databases → D1 → finanza-db**, oppure con `npx wrangler d1 list`. Il nome `finanza-db` da solo non basta: l'errore `10021` indica che l'ID nel file è ancora il segnaposto o non corrisponde a un database del tuo account.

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

La migrazione crea le tabelle per utenti, sessioni, portafoglio virtuale, posizioni, operazioni e snapshot. Le simulazioni hanno 25.000 € iniziali per impostazione predefinita; il portafoglio multi-asset ha un saldo separato di 100.000 €. Il Worker raccoglie i dati ogni cinque minuti. Per controllare la pubblicazione, apri `https://finanza.cristopher-facchinelli.workers.dev/api/health`: deve rispondere con JSON e `status: "ok"`. Se risponde indicando che D1 non è associato, il binding o il `database_id` non è ancora impostato.

## Avvio locale (sviluppo)

Per provare il backend Node originale in locale, installa Node.js, apri un terminale in questa cartella e avvia:

```powershell
npm start
```

Apri <http://localhost:3000>. Questo processo serve solo allo sviluppo locale: il sito pubblicato su Cloudflare non dipende dal PC. HTTPS locale e tunnel Windows non servono alla pubblicazione Cloudflare.

## Account e simulazioni

Gli account si registrano dalla schermata iniziale. Nel Worker le password sono protette con PBKDF2 e le sessioni usano cookie `HttpOnly`, `Secure` e `SameSite=Strict`; account e simulazioni persistono in D1. Ogni account può creare fino a 20 simulazioni, ciascuna con valuta (EUR, USD, GBP, CHF, JPY, HKD, AUD o CNY), capitale virtuale, posizioni, watchlist e cronologia separati. Le sessioni scadono dopo 7 giorni.

Compra e vendi sono operazioni esclusivamente virtuali. Il prezzo viene sempre recuperato automaticamente dal server al momento dell’ordine; senza un provider configurato viene usato un prezzo simulato. Il server controlla fondi, quantità e valuta e salva l’operazione.

## Mercati e quotazioni

Il catalogo locale contiene 72 strumenti: azioni, indici globali, ETF, proxy obbligazionari, valute, materie prime e crypto. Con un provider configurato e dopo l’accesso, il caricamento iniziale aggiunge fino a 300 simboli per fonte dai cataloghi disponibili (Twelve Data, FMP e Finnhub); la ricerca testuale interroga in sequenza tutti i provider configurati. I risultati sono deduplicati e il backend limita il catalogo combinato a 1.000 strumenti. I grafici continuano a usare i widget TradingView.

Sono supportate quattro fonti con fallback automatico: Twelve Data, Finnhub, Financial Modeling Prep (FMP) e Alpha Vantage. Sul Worker, salva le chiavi come Worker Secrets e imposta `MARKET_DATA_PROVIDER_ORDER` tra le variabili; le chiavi non vengono inviate al browser. Se una fonte fallisce o raggiunge il proprio limite, il Worker prova la successiva e alla fine usa il prezzo simulato. La ricerca strumenti usa le stesse fonti quando sono configurate.

```powershell
# Solo per il backend Node locale: copia .env.example in .env e inserisci le chiavi
npm start
```

I piani e le licenze determinano borse, ritardi, limiti e possibilità di mostrare i dati; verifica le condizioni del provider prima dell’uso. Alpha Vantage restituisce per impostazione predefinita prezzi a fine giornata; con un piano idoneo puoi impostare `ALPHA_VANTAGE_ENTITLEMENT=delayed` o `realtime` per i dati USA. FMP dichiara un limite di 250 chiamate al giorno nel piano gratuito, perciò l’app mette in cache storici, prezzi e notizie. Senza chiavi, il catalogo resta disponibile e gli ordini usano automaticamente un prezzo simulato, segnalato nella schermata.

Il prezzo selezionato si aggiorna automaticamente ogni 15 secondi mentre la pagina è attiva. Quando compri o vendi, il server recupera di nuovo il prezzo al momento dell’ordine e lo salva nell’operazione. Usa il primo provider configurato che risponde; senza chiavi disponibili usa un prezzo simulato, indicato chiaramente nell’interfaccia. Il campo prezzo nell’ordine è bloccato per evitare inserimenti manuali.

## Backend multi-asset e API

Il Worker Cloudflare usa D1 per la persistenza; le chiamate ai provider sono eseguite con `fetch`, retry e cache lato Worker. Le chiavi sono `TWELVE_DATA_API_KEY`, `FINNHUB_API_KEY`, `FMP_API_KEY` e `ALPHA_VANTAGE_API_KEY`; `MARKET_DATA_PROVIDER_ORDER` imposta l’ordine di preferenza. Prezzi e storico provano le fonti configurate; le notizie aggregano Finnhub, FMP e Alpha Vantage e vengono deduplicate. Senza chiavi vengono forniti prezzi, indicatori e notizie simulati, così il flusso resta avviabile.

La watchlist include AAPL, MSFT e NVDA (azioni), IEF, TLT e SHY (proxy Treasury), LQD e HYG (proxy corporate). Portafoglio, posizioni, ordini e snapshot sono separati per account e persistono nel database D1; il saldo iniziale è 100.000 €. Gli snapshot vengono raccolti ogni cinque minuti e tramite le API. Gli ordini simulati applicano una commissione predefinita dello 0,1%, modificabile con `SIMULATION_FEE_RATE`.

Gli endpoint richiedono un account autenticato:

| Metodo e percorso | Funzione |
| --- | --- |
| `GET /api/market-data` | Watchlist, prezzi, variazioni, RSI(14), SMA(20/50) e notizie; `?refresh=1` forza la raccolta. |
| `GET /api/portfolio` | Saldo, valore totale, posizioni e ordini recenti. |
| `POST /api/portfolio/trades` | Esegue un ordine: `{ "ticker":"AAPL", "action":"BUY", "quantity":1 }`. Il prezzo viene dal servizio di mercato. |
| `GET /api/portfolio/trades` | Cronologia degli ordini. |
| `GET /api/portfolio/snapshots` | Snapshot storici; `?limit=20` (massimo 100). |
| `GET /api/agent/decisions` | Contesto corrente e decisioni JSON validate del modulo segnaposto. |
| `POST /api/agent/cycle` | Raccoglie un nuovo snapshot, genera decisioni, esegue BUY/SELL simulati e registra il ciclo. |

Gli ordini accettano `asset_class` solo tra `STOCK`, `GOV_BOND` e `CORP_BOND` internamente; la classe è determinata dal ticker per gli ordini manuali. Le decisioni dell’agente contengono regime, azione, convinzione e motivazione. Il modulo deterministico non chiama modelli AI e il ciclo limita gli acquisti simulati a un piccolo importo per ticker.
