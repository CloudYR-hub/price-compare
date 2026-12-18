# Price Compare

Maisto prekių kainų palyginimo sistema Lietuvos prekybos centruose (Maxima, Rimi, Iki, Lidl).

KTU „Sistemų API technologijos“ inžinerinis projektas. Sistemą sudaro sava REST API
(Node + Express + TypeScript), sava PostgreSQL duomenų bazė ir React vartotojo sąsaja.

## Ką sistema daro

- Rodo visus produktus ir kiekvieno produkto šiandien galiojančias kainas visuose
  prekybos centruose, pigiausią pirma.
- Apskaičiuoja **kainą už vienetą** (1 kg / 1 l / 1 vnt.), todėl galima palyginti
  skirtingo dydžio pakuotes.
- Apskaičiuoja **viso krepšelio sumą kiekvienam prekybos centrui** ir parodo, kurių
  prekių tam centrui trūksta.
- Registracija, prisijungimas (JWT) ir administratoriaus teisėmis apsaugotas
  produktų bei kainų įrašymas.

## Reikalavimai

- Node.js 20+
- Docker Desktop (PostgreSQL veikia konteineryje)

## Paleidimas

1. Nukopijuok aplinkos kintamųjų failą ir įrašyk savo reikšmes:

   ```bash
   cp .env.example .env
   ```

   `JWT_SECRET` turi būti ilga atsitiktinė reikšmė, pavyzdžiui:

   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
   ```

2. Sertifikatas HTTPS ryšiui (vieną kartą):

   ```bash
   cd backend && npm run certs
   ```

   Sukuriamas savarankiškai pasirašytas (self-signed) sertifikatas `backend/certs/`.
   Naršyklė dėl jo parodys įspėjimą — tai normalu, nes sertifikato niekas patikimas
   nepasirašė. Be šių failų serveris paleidžiamas paprastu HTTP.

3. Duomenų bazė:

   ```bash
   docker compose up -d
   ```

   `db/schema.sql` ir `db/seed.sql` įvykdomi automatiškai, bet **tik kuriant naują
   duomenų bazės volume**. Jei reikia perkurti nuo nulio:

   ```bash
   docker compose down -v && docker compose up -d
   ```

4. Backend:

   ```bash
   cd backend
   npm install
   npm run dev          # https://localhost:3000
   ```

5. Frontend (kitame terminale):

   ```bash
   cd frontend
   npm install
   npm run dev          # https://localhost:5173
   ```

Testinis administratorius iš `db/seed.sql`: `admin@price-compare.local` / `admin12345`
(tik vietiniam naudojimui).

## API

Visi atsakymai yra JSON. Klaidos formatas visada `{ "error": "..." }`.

### Vieši (autentifikacijos nereikia)

| Metodas | Kelias | Aprašymas |
| --- | --- | --- |
| GET | `/api/health` | Būsenos patikra |
| GET | `/api/products` | Visi produktai |
| GET | `/api/products?include=prices` | Visi produktai su šiandienos kainomis kiekviename centre (katalogo lentelė) |
| GET | `/api/products/:id` | Produktas + šiandien galiojančios kainos su `unit_price` |
| GET | `/api/shops` | Visi prekybos centrai |
| POST | `/api/basket/compare` | Krepšelio suma kiekvienam prekybos centrui |
| POST | `/api/auth/register` | Nauja paskyra (rolė visada `user`) |
| POST | `/api/auth/login` | Grąžina JWT žetoną |

### Tik administratoriui (`Authorization: Bearer <token>`)

| Metodas | Kelias | Aprašymas |
| --- | --- | --- |
| POST | `/api/products` | Sukuria produktą (201 + `Location`) |
| PUT | `/api/products/:id` | Pakeičia visą produktą |
| DELETE | `/api/products/:id` | Ištrina produktą (204) |
| POST | `/api/prices` | Įrašo kainą |
| POST | `/api/shops/:shopId/leaflets` | Įkelia to prekybos centro leidinio PDF (`Content-Type: application/pdf`, iki 25 MB). Claude API nuskaito prekes ir kainas, jos patikrinamos ir įrašomos viena transakcija |

### Pavyzdys: krepšelio palyginimas

```bash
curl -X POST http://localhost:3000/api/basket/compare \
  -H "Content-Type: application/json" \
  -d '{"items":[{"product_id":2,"quantity":2},{"product_id":3,"quantity":1}]}'
```

Atsakyme prekybos centrai surikiuoti taip: pirma tie, kurie turi **visas** krepšelio
prekes (pigiausias pirma), paskui tie, kuriems prekių trūksta. Nepilno krepšelio suma
yra mažesnė ne todėl, kad ten pigiau, todėl `complete: false` ir `missing` laukai
rodomi atskirai.

## Naudojami HTTP būsenos kodai

| Kodas | Kada |
| --- | --- |
| 200 | Sėkmingas skaitymas arba atnaujinimas |
| 201 | Įrašas sukurtas |
| 204 | Ištrinta, turinio nėra |
| 400 | Netinkami įvesties duomenys |
| 401 | Nėra žetono arba žetonas negalioja |
| 403 | Žetonas geras, bet nepakanka teisių |
| 404 | Tokio kelio arba įrašo nėra |
| 409 | El. paštas jau užregistruotas |
| 413 | Užklausos kūnas per didelis |
| 415 | Netinkamas turinio tipas (ne `application/pdf`) |
| 429 | Per daug užklausų (rate limit) |
| 500 | Serverio klaida |

## Saugumo priemonės

Užduotyje reikalaujamos kibernetinio saugumo technologijos ir kaip jos įgyvendintos.

### Saugus komunikavimo protokolas (TLS / HTTPS)

- Serveris paleidžiamas per Node `https` modulį, kai `backend/certs/` yra sertifikatas
  (`npm run certs`). Derybų metu naudojamas **TLS 1.3**, šifras
  `TLS_AES_256_GCM_SHA384`.
- `Strict-Transport-Security: max-age=31536000; includeSubDomains` siunčiamas tik per
  HTTPS — naršyklei nurodoma į šį serverį daugiau nesikreipti paprastu HTTP.
- Frontend naudoja tą patį sertifikatą, todėl ir jis veikia per HTTPS; `api.ts`
  kreipiasi tuo pačiu protokolu kaip ir pats puslapis (mixed content apsauga).
- Realioje aplinkoje self-signed sertifikatas keičiamas tikru (pvz. Let's Encrypt).

### Saugus slaptažodžių įvedimas ir saugojimas

- Slaptažodžiai saugomi tik kaip **bcrypt** maišos (10 raundų). Atviro slaptažodžio
  duomenų bazėje nėra ir API jo niekada negrąžina.
- Minimalus ilgis 8 simboliai; ilgis ribojamas iki 72 baitų, nes bcrypt ilgesnį
  slaptažodį tyliai nukirstų.
- Formoje naudojamas `type="password"`, o pats slaptažodis keliauja per TLS.
- Prisijungimo klaida vienoda ir blogam el. paštui, ir blogam slaptažodžiui; maišos
  palyginimas atliekamas net kai vartotojo nėra, kad atsakymo laikas neatskleistų,
  kurie el. paštai registruoti.

### Naudotojų autentifikacija ir autorizacija

- **Autentifikacija**: JWT žetonas, galiojantis 2 val., pasirašytas `JWT_SECRET`
  paslaptimi. Serveris neužsikrauna, jei paslapties nėra.
- **Autorizacija**: `requireAuth` (401 — nežinome, kas tu) ir `requireAdmin`
  (403 — žinome, bet neturi teisių) yra atskiri middleware.
- Rolė niekada neimama iš užklausos kūno, todėl registruojantis neįmanoma pasiskelbti
  administratoriumi — ją nustato duomenų bazės stulpelio `DEFAULT 'user'`.
- Žetonas frontend'e laikomas tik atmintyje (ne `localStorage`), todėl įsiterpęs
  skriptas neturi iš kur jo pavogti.

### Apkrovos valdymas ir apsauga nuo DDoS

- **Rate limiting**: 100 užklausų / 15 min bendrai ir 10 užklausų / 15 min
  prisijungimui bei registracijai (apsauga nuo slaptažodžių perrinkimo).
- **Užklausos kūno ribos**: 10 kB JSON, 25 MB PDF failui.
- **Laiko ribos jungtims**: `headersTimeout` 10 s, `requestTimeout` 30 s,
  `keepAliveTimeout` 5 s — apsauga nuo „slowloris“ tipo atakos, kai klientas laiko
  jungtį atvirą siųsdamas duomenis po baitą.
- Duomenų bazės portas `docker-compose.yaml` prijungtas prie `127.0.0.1`, todėl
  iš tinklo nepasiekiamas.

### Apdorojamų duomenų sauga

- **Parametrizuotos SQL užklausos** (`$1`, `$2`) visur, įskaitant masyvus
  (`= ANY($1::int[])`). SQL eilutės niekur nekonstruojamos iš vartotojo duomenų,
  todėl SQL injekcija neįmanoma. Dinamiškai keičiamos reikšmės (pvz. `unit`,
  `include`) tikrinamos pagal baltąjį sąrašą.
- **Įvesties validacija** kiekviename rašymo kelyje (`logic/validation.ts`).
- **Failo tipas tikrinamas pagal turinį**, ne pagal `Content-Type` antraštę:
  PDF turi prasidėti baitais `%PDF-`.
- **Saugumo antraštės** (`middleware/securityHeaders.ts`): `X-Content-Type-Options:
  nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`,
  `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`,
  `Cross-Origin-Resource-Policy: same-site`.
- **CORS**: leidžiamos tik iš anksto nurodytos kilmės (`CORS_ORIGIN`).
- **Klaidos nerodo vidinių detalių**: klientas gauna `{ "error": "Internal server
  error" }`, tikroji klaida rašoma tik į serverio logą. `X-Powered-By` išjungta.
- **Paslaptys nepatenka į repozitoriją**: `.env` ir `certs/` yra `.gitignore`
  sąraše; repozitorijoje tik `.env.example`.
- **Duomenys iš dirbtinio intelekto netikimi**: viskas, ką grąžina Claude API,
  pertikrinama tomis pačiomis validacijos funkcijomis ir tik tada rašoma į duomenų
  bazę parametrizuotomis užklausomis, vienoje transakcijoje.

## Struktūra

```
backend/src
  config/env.ts        aplinkos kintamieji nuskaitomi ir patikrinami vienoje vietoje
  config/db.ts         vienas pg Pool
  logic/unitPrice.ts   kaina už 1 kg / l / vnt.
  logic/basket.ts      krepšelio suma kiekvienam prekybos centrui
  logic/validation.ts  įvesties patikros
  middleware/auth.ts   requireAuth (401) ir requireAdmin (403), JWT kūrimas
  middleware/errors.ts bendras klaidų apdorojimas ir 404 nežinomiems keliams
  middleware/rateLimit.ts
  routes/              po vienas Router kiekvienam resursui
  server.ts            sudeda viską ir klausosi porto

frontend/src
  api.ts               fetch užklausos į API, JWT antraštė
  types.ts             bendri tipai
  format.ts            kainų ir dydžių formatavimas (lt-LT: 1,09 €)
  components/Catalog.tsx      katalogo lentelė su kainomis visuose centruose
  components/BasketPanel.tsx  krepšelis ir palyginimo rezultatai
  components/AuthPage.tsx     prisijungimas ir registracija
  components/AdminPage.tsx    administratoriaus puslapis (sujungia du žemiau)
  components/PdfImport.tsx    leidinio PDF įkėlimas
  components/ManualEntry.tsx  rankinis prekių ir kainų įrašymas
  App.tsx              vieno puslapio išdėstymas ir bendra būsena

db/schema.sql          lentelės, ENUM tipai, CHECK apribojimai
db/seed.sql            4 prekybos centrai, 21 produktas, kainos, akcijos, administratorius
```

## Skaičiavimo logika

`logic/unitPrice.ts` — produktų dydžiai duomenų bazėje visada saugomi baziniais
vienetais (500 g → 0.5 kg), todėl kaina už vienetą yra `price / size`, apvalinta iki
centų. Jei duomenys netinkami (dydis 0), grąžinama `null`, o ne `Infinity`.

`logic/basket.ts` — kiekvienam prekybos centrui sudedamos eilutės
`price × quantity` (apvalinant kiekvieną eilutę, kaip kvite), suskaičiuojama, kurių
prekių tas centras neturi, ir rezultatai surikiuojami: pilni krepšeliai pirma.

Abu moduliai nieko nežino nei apie HTTP, nei apie SQL — juos galima naudoti ir
tikrinti atskirai.

## Kas sąmoningai neįtraukta

- Išoriniai API (leidinių PDF skaitymas su Claude API, Google Places parduotuvių
  žemėlapis) — neprivaloma dalis, reikalauja mokamų API raktų. PDF įkėlimo kelias
  (`POST /api/shops/:shopId/leaflets`) jau veikia: failas priimamas, patikrinama rolė, tipas pagal
  pačius baito duomenis (`%PDF-`) ir dydis, bet be `ANTHROPIC_API_KEY` serveris
  atsako 503, nes nėra kuo jo perskaityti.
- Vienetiniai testai ir kelionės į parduotuvę kainos skaičiavimas.
