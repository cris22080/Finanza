# Lume — Finanza

Dashboard privata di simulazione per azioni, ETF, valute, indici e benchmark obbligazionari.

## Avvio locale

Installa Node.js, apri un terminale in questa cartella e avvia:

```powershell
npm start
```

Apri <http://localhost:3000>. Il server ascolta su tutte le interfacce di rete e indica gli indirizzi raggiungibili. Gli altri dispositivi devono trovarsi su una rete che raggiunge il PC; il firewall può richiedere una regola per la porta scelta. Le password possono essere inviate solo da `localhost` in HTTP; l’accesso remoto agli account richiede HTTPS.

Per usare certificati TLS direttamente nel server, imposta `TLS_CERT` e `TLS_KEY` oppure `TLS_PFX` (e `TLS_PFX_PASSPHRASE` se necessario) prima di `npm start`. Per un server Windows su rete locale puoi eseguire `setup-lan-https.ps1` dalla cartella del progetto: genera un certificato per `192.168.1.202`, salva il PFX in `data/https` e aggiorna `.env`. Copia il solo file `.cer` sul PC client e importalo in `Certificati attendibili` per l'utente corrente; poi riavvia Lume e apri `https://192.168.1.202:3000`. Riserva l'indirizzo IP nel router o aggiorna il certificato se cambia. Se termini TLS con un reverse proxy affidabile, imposta invece `TRUST_PROXY_TLS=1` e assicurati che il proxy sostituisca `X-Forwarded-Proto` con il valore corretto. Non pubblicare il server direttamente su Internet senza HTTPS e una configurazione di rete sicura.

## Account e simulazioni

Gli account si registrano dalla schermata iniziale. Le password sono memorizzate con hash scrypt; cookie di sessione `HttpOnly` e `SameSite=Strict`. Ogni account può creare fino a 20 simulazioni, ciascuna con valuta (EUR, USD, GBP, CHF, JPY, HKD, AUD o CNY), capitale virtuale, posizioni, watchlist e cronologia separati. I dati persistono in `data/store.json`, escluso da Git. Le sessioni scadono dopo 7 giorni e vanno rifatte dopo un riavvio del server.

Compra e vendi sono operazioni esclusivamente virtuali. Il prezzo viene sempre recuperato automaticamente dal server al momento dell’ordine; senza un provider configurato viene usato un prezzo simulato. Il server controlla fondi, quantità e valuta e salva l’operazione.

## Mercati e quotazioni

Il catalogo locale contiene 72 strumenti: azioni, indici globali, ETF, proxy obbligazionari, valute, materie prime e crypto. Con un provider configurato e dopo l’accesso, il caricamento iniziale aggiunge fino a 300 simboli per fonte dai cataloghi disponibili (Twelve Data, FMP e Finnhub); la ricerca testuale interroga in sequenza tutti i provider configurati. I risultati sono deduplicati e il backend limita il catalogo combinato a 1.000 strumenti. I grafici continuano a usare i widget TradingView.

Sono supportate quattro fonti con fallback automatico: Twelve Data, Finnhub, Financial Modeling Prep (FMP) e Alpha Vantage. Inserisci una o più chiavi nel file `.env` usando `.env.example` come modello; l’ordine di priorità si cambia con `MARKET_DATA_PROVIDER_ORDER`. Le chiavi non vengono inviate al browser. Se una fonte fallisce o raggiunge il proprio limite, il server prova la successiva e alla fine usa il prezzo simulato. La ricerca strumenti usa le stesse fonti quando sono configurate.

```powershell
Copy-Item .env.example .env
# Inserisci le chiavi disponibili nel file .env
npm start
```

I piani e le licenze determinano borse, ritardi, limiti e possibilità di mostrare i dati; verifica le condizioni del provider prima dell’uso. Alpha Vantage restituisce per impostazione predefinita prezzi a fine giornata; con un piano idoneo puoi impostare `ALPHA_VANTAGE_ENTITLEMENT=delayed` o `realtime` per i dati USA. FMP dichiara un limite di 250 chiamate al giorno nel piano gratuito, perciò l’app mette in cache storici, prezzi e notizie. Senza chiavi, il catalogo resta disponibile e gli ordini usano automaticamente un prezzo simulato, segnalato nella schermata.

Il prezzo selezionato si aggiorna automaticamente ogni 15 secondi mentre la pagina è attiva. Quando compri o vendi, il server recupera di nuovo il prezzo al momento dell’ordine e lo salva nell’operazione. Usa il primo provider configurato che risponde; senza chiavi disponibili usa un prezzo simulato, indicato chiaramente nell’interfaccia. Il campo prezzo nell’ordine è bloccato per evitare inserimenti manuali.

## Backend multi-asset e API

Il backend richiede Node.js 22.5 o superiore e usa SQLite integrato in Node. Le API finanziarie sono facoltative. Le chiavi sono `TWELVE_DATA_API_KEY`, `FINNHUB_API_KEY`, `FMP_API_KEY` e `ALPHA_VANTAGE_API_KEY`; `MARKET_DATA_PROVIDER_ORDER` imposta l’ordine di preferenza. Prezzi e storico provano le fonti configurate; le notizie aggregano Finnhub, FMP e Alpha Vantage e vengono deduplicate. Senza chiavi vengono forniti prezzi, indicatori e notizie simulati, così il flusso resta avviabile. I prezzi del portafoglio sono convertiti in EUR, usando i provider disponibili oppure un cambio simulato.

La watchlist include AAPL, MSFT e NVDA (azioni), IEF, TLT e SHY (proxy Treasury), LQD e HYG (proxy corporate). Portafoglio, posizioni, ordini e snapshot sono separati per account e persistono in `data/portfolio.sqlite`; il saldo iniziale è 100.000 €. Gli snapshot vengono raccolti all’avvio e ogni cinque minuti, oltre che tramite le API. Gli ordini simulati applicano una commissione predefinita dello 0,1%, modificabile con `SIMULATION_FEE_RATE`.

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
