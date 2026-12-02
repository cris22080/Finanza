import { sp500Companies } from './market-sp500.mjs';
import { starterMarkets } from './market-catalog.mjs';

const usEtfs = [
  'SPY','VOO','IVV','SPLG','RSP','QQQ','QQQM','VTI','ITOT','SCHB','IWM','VTWO','DIA','SCHD','VIG','DGRO','VYM','HDV','JEPI','JEPQ',
  'XLK','XLF','XLE','XLV','XLI','XLY','XLP','XLU','XLB','XLC','SMH','SOXX','IGV','IHI','XBI','IBB','ARKK','ARKG','ARKW','CIBR',
  'TLT','IEF','SHY','GOVT','SGOV','BIL','SHV','TIP','TLH','VGIT','VGLT','VGSH','AGG','BND','BNDX','LQD','VCIT','VCSH','HYG','JNK',
  'MUB','SUB','EMB','BNDW','PFF','USHY','SPHY','FLOT','ANGL','IGIB','IGSB','BSV','BIV','BLV','MBB','VMBS','TIPS','SCHZ','IUSB','NEAR',
  'GLD','IAU','SLV','USO','UNG','DBC','PDBC','CORN','WEAT','CPER','VNQ','SCHH','REET','REM','KRE','KBE','XOP','XME','GDX','GDXJ',
  'EFA','VEA','IEFA','VXUS','IEMG','VWO','EEM','EWJ','EWG','EWU','EWQ','EWI','EWP','EWL','EWA','INDA','FXI','KWEB','ACWI','URTH'
];

const europeEtfs = [
  'VWCE.DE','VWRL.L','SWDA.L','IWDA.AS','CSPX.L','SXR8.DE','EUNL.DE','EIMI.L','EMIM.L','AGGH.L','VAGF.L','XEON.DE','CSH2.PA',
  'SGLN.L','EUNA.DE','IEAC.L','IBTM.L','IDTL.L','IS3N.DE','IQQH.DE','EXSA.DE','MEUD.PA','EUNK.DE','QDVE.DE','IUIT.L','VUSA.L'
];

const italy = [
  ['ENEL.MI','Enel'],['ENI.MI','Eni'],['ISP.MI','Intesa Sanpaolo'],['UCG.MI','UniCredit'],['STLAM.MI','Stellantis'],['RACE.MI','Ferrari'],['G.MI','Generali'],
  ['MONC.MI','Moncler'],['PRY.MI','Prysmian'],['TRN.MI','Terna'],['SRG.MI','Snam'],['ENAV.MI','ENAV'],['INW.MI','Inwit'],
  ['PST.MI','Poste Italiane'],['TIT.MI','Telecom Italia'],['MB.MI','Mediobanca'],['BMED.MI','Banca Mediolanum'],['BAMI.MI','Banco BPM'],['BPE.MI','BPER Banca'],
  ['BMPS.MI','Banca Monte dei Paschi di Siena'],['NEXI.MI','Nexi'],['AMP.MI','Amplifon'],['BZU.MI','Buzzi'],['CPR.MI','Campari'],['DIA.MI','DiaSorin'],
  ['HER.MI','Hera'],['IG.MI','Italgas'],['LDO.MI','Leonardo'],['LUX.MI','Lottomatica'],['PIRC.MI','Pirelli'],['TEN.MI','Tenaris'],['UNI.MI','Unipol'],
  ['A2A.MI','A2A'],['BFF.MI','BFF Bank'],['ERG.MI','ERG'],['IVG.MI','Iveco Group'],['REC.MI','Recordati'],['SL.MI','San Lorenzo'],['TIP.MI','Tamburi Investment Partners']
];

const europeStocks = [
  ['SAP.DE','SAP'],['SIE.DE','Siemens'],['ALV.DE','Allianz'],['DTE.DE','Deutsche Telekom'],['AIR.PA','Airbus'],['MC.PA','LVMH'],['OR.PA','L’Oréal'],['TTE.PA','TotalEnergies'],
  ['SAN.PA','Sanofi'],['SU.PA','Schneider Electric'],['BNP.PA','BNP Paribas'],['AI.PA','Air Liquide'],['RMS.PA','Hermès'],['DG.PA','Vinci'],['EN.PA','Bouygues'],
  ['ASML.AS','ASML'],['INGA.AS','ING Group'],['ADYEN.AS','Adyen'],['UNA.AS','Unilever'],['PRX.AS','Prosus'],['IBE.MC','Iberdrola'],['SAN.MC','Banco Santander'],
  ['ITX.MC','Inditex'],['BBVA.MC','BBVA'],['TEF.MC','Telefónica'],['NOVO-B.CO','Novo Nordisk'],['DSV.CO','DSV'],['NDA-FI.HE','Nordea'],['NOKIA.HE','Nokia'],
  ['VOLV-B.ST','Volvo'],['ERIC-B.ST','Ericsson'],['EQNR.OL','Equinor'],['DNB.OL','DNB Bank'],['NESN.SW','Nestlé'],['ROG.SW','Roche'],['NOVN.SW','Novartis'],
  ['UBSG.SW','UBS'],['ABI.BR','AB InBev'],['UMG.AS','Universal Music Group'],['ENR.DE','Siemens Energy'],['BAS.DE','BASF'],['BAYN.DE','Bayer'],['BMW.DE','BMW'],['MBG.DE','Mercedes-Benz'],
  ['MUV2.DE','Munich Re'],['DBK.DE','Deutsche Bank'],['IFX.DE','Infineon'],['ADS.DE','Adidas'],['RWE.DE','RWE'],['VOW3.DE','Volkswagen'],['HEIA.AS','Heineken'],['AD.AS','Ahold Delhaize']
];

const indices = [
  ['^GSPC','S&P 500','USD'],['^DJI','Dow Jones Industrial Average','USD'],['^IXIC','Nasdaq Composite','USD'],['^NDX','Nasdaq 100','USD'],['^RUT','Russell 2000','USD'],['^VIX','CBOE Volatility Index','USD'],
  ['^FTSE','FTSE 100','GBP'],['^GDAXI','DAX','EUR'],['^STOXX50E','EURO STOXX 50','EUR'],['^FCHI','CAC 40','EUR'],['^IBEX','IBEX 35','EUR'],['^AEX','AEX','EUR'],['FTSEMIB.MI','FTSE MIB','EUR'],
  ['^N225','Nikkei 225','JPY'],['^HSI','Hang Seng Index','HKD'],['^AXJO','S&P/ASX 200','AUD'],['^BSESN','BSE Sensex','INR'],['^GSPTSE','S&P/TSX Composite','CAD'],['^BVSP','Bovespa','BRL'],['^KS11','KOSPI','KRW']
];

const crypto = [
  ['BTC-USD','Bitcoin'],['ETH-USD','Ethereum'],['SOL-USD','Solana']
];

function instrument(symbol, name, type, exchange, currency, country) {
  return { name, symbol, displaySymbol: symbol, exchange, type, currency, country };
}

function canonicalSymbol(item) {
  const symbol=String(item.symbol||'').toUpperCase(),exchange=String(item.exchange||'').toUpperCase();
  return !symbol.includes('.')&&exchange==='MIL'?`${symbol}.MI`:symbol;
}
function yahooSymbolFor(item) {
  const symbol=String(item.symbol||'');
  return !symbol.includes('.')&&String(item.exchange||'').toUpperCase()==='MIL'?`${symbol}.MI`:symbol;
}

const bySymbol = new Map();
for (const item of starterMarkets) bySymbol.set(canonicalSymbol(item), item);
for (const row of sp500Companies) {
  const symbol = String(row.Symbol || '').replaceAll('.', '-').trim();
  if (symbol&&!bySymbol.has(symbol.toUpperCase())) bySymbol.set(symbol.toUpperCase(), instrument(symbol, row.Name || symbol, 'Equity', 'USA', 'USD', 'USA'));
}
for (const symbol of usEtfs) if(!bySymbol.has(symbol.toUpperCase())) bySymbol.set(symbol.toUpperCase(), instrument(symbol, symbol, 'ETF', 'USA', 'USD', 'USA'));
for (const symbol of europeEtfs) if(!bySymbol.has(symbol.toUpperCase())) bySymbol.set(symbol.toUpperCase(), instrument(symbol, symbol, 'ETF', symbol.split('.').at(-1), 'EUR', 'Europe'));
for (const [symbol, name] of italy) if(!bySymbol.has(canonicalSymbol({symbol,exchange:'MIL'}))) bySymbol.set(canonicalSymbol({symbol,exchange:'MIL'}), instrument(symbol, name, 'Equity', 'MIL', 'EUR', 'Italy'));
for (const [symbol, name] of europeStocks) {
  const suffix = symbol.split('.').at(-1);
  const currency = ({DE:'EUR',PA:'EUR',AS:'EUR',MC:'EUR',CO:'DKK',HE:'EUR',ST:'SEK',OL:'NOK',SW:'CHF',BR:'EUR'})[suffix] || 'EUR';
  bySymbol.set(symbol.toUpperCase(), instrument(symbol, name, 'Equity', suffix, currency, 'Europe'));
}
for (const [symbol, name, currency] of indices) if(!bySymbol.has(symbol.toUpperCase())) bySymbol.set(symbol.toUpperCase(), instrument(symbol, name, 'Index', 'INDEX', currency, 'Global'));
for (const [symbol, name] of crypto) if(!bySymbol.has(symbol.toUpperCase())) bySymbol.set(symbol.toUpperCase(), instrument(symbol, name, 'Crypto', 'CRYPTO', 'USD', 'Global'));

export const marketUniverse = [...bySymbol.values()];
export const yahooUniverseSymbols = [...new Set(marketUniverse.map(yahooSymbolFor))];
export const yahooSymbolAliases = new Map(marketUniverse.map(item => [yahooSymbolFor(item).toUpperCase(), item.symbol]));

