# Il matrimonio di Tiziana e Mirko

Sito del 25 settembre 2027: programma della giornata, pagina personale per ogni invito aperta dal suo QR code, e pannello per gestire invitati, tavoli e programma.

- `frontend/`: Next.js 16
- `backend/`: Laravel Rust 0.7 (beta) con database SQLite
- `compose.yaml` e `Caddyfile`: messa online su un VPS, con HTTPS automatico

| Indirizzo | Chi lo usa |
| --- | --- |
| `/` | tutti |
| `/i/CODICE` | gli invitati, dal QR code |
| `/sposi` | solo gli sposi, con email e password |

## Metterlo online

Servono un VPS con Docker, le porte 80 e 443 libere e un dominio che punta all'IP del VPS.

```sh
git clone https://github.com/mirkomario/wedding-site && cd wedding-site
cp .env.example .env
echo "base64:$(openssl rand -base64 32)"   # copia il risultato in APP_KEY
nano .env                                  # scrivi DOMINIO e APP_KEY
docker compose up -d --build
docker compose exec api ./matrimonio-api sposi:accesso
```

L'ultimo comando chiede nome, email e password e crea l'accesso al pannello. Si può ripetere per il secondo sposo, o con la stessa email per cambiare password.

La prima compilazione di Rust è lunga: diversi minuti su due core. Se si interrompe per mancanza di memoria, aggiungi dello swap al VPS.

Se sul VPS c'è già un server web sulle porte 80 e 443, togli il servizio `caddy` da `compose.yaml`, pubblica le porte di `web` e `api` su `127.0.0.1` e replica le due regole del `Caddyfile`: `/api/*` va ad `api`, tutto il resto a `web`. Il proxy deve passare gli header `Host`, `X-Forwarded-For` e `X-Forwarded-Proto`.

**I QR code contengono il dominio.** Stampali solo dalla pagina QR code aperta sul dominio definitivo, e poi non cambiarlo.

### Aggiornare

```sh
git pull && docker compose up -d --build
```

### Backup

`./backup.sh` salva il database in `backup/` e tiene le ultime 30 copie. Ogni notte, con `crontab -e`:

```
15 3 * * * /percorso/wedding-site/backup.sh
```

Il file contiene nomi e allergie degli invitati: non va in Git (è già escluso) e va cancellato quando non serve più.

## Provarlo sul proprio computer

Basta Docker. Su Windows, doppio clic su `avvia-locale.bat`. Altrove:

```sh
docker compose -f compose.locale.yaml up -d --build
docker compose -f compose.locale.yaml exec api ./matrimonio-api sposi:accesso
```

Il sito è su http://localhost:3080. I dati restano separati da quelli online.

## Lavorare sul codice

Servono Rust 1.99 o successivo e Node 22 o successivo.

```sh
cd backend
cp .env.example .env
cargo run -- key:generate
cargo run -- migrate
cargo run -- db:seed
cargo run -- sposi:accesso
cargo run
```

In un altro terminale:

```sh
cd frontend
npm install
npm run dev
```

Il sito è su http://localhost:3000. I test del backend si lanciano con `cargo test`.

## Da sapere

- Il programma di partenza viene dalla scheda della villa. Quello modificato dal pannello non viene mai sovrascritto.
- Le animazioni (GSAP e WebGL) si spengono da sole per chi ha chiesto meno movimento al proprio dispositivo, e senza WebGL resta la versione ferma.
- "Aggiungi un elenco" accetta anche un file `.json` con età e allergie. Quei file contengono dati personali: non metterli in questo repo.
- Laravel Rust è in beta: `Cargo.lock` blocca le versioni provate. Prima di aggiornarlo, leggi le note di rilascio e rilancia i test.
- Nomi degli sposi e data sono in `frontend/lib/wedding.ts` e `frontend/app/page.tsx`. Tutto il resto si cambia dal pannello.
- Chi risponde "non riesco a venire" libera il suo posto a tavola.
- Chi è invitato solo alla torta vede solo i momenti segnati per lui, e non compare nei tavoli. La home pubblica, se il programma è visibile, lo mostra intero a chiunque.
- Il sito chiede ai motori di ricerca di non indicizzarlo.
