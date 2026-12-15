# Coach Cucchiara – Silence. Run.®

Sito statico su [www.coachcucchiara.it](https://www.coachcucchiara.it/), pubblicato da GitHub Pages da `main` (cartella radice). Non rimuovere `CNAME`, il file di verifica Google, la configurazione consenso o gli URL già indicizzati. Questo sito non usa Apache: il file storico `.htaccess` non configura GitHub Pages.

## Controlli

- `python3 _checks/check-site.py`: HTML, ID/ancoraggi, link e immagini responsive, canonical e sitemap.
- Il workflow [Site quality](.github/workflows/site-quality.yml) usa Chromium mobile su un server locale: prova menu, preferenze cookie, candidatura e caricamento copertina. Blocca richieste esterne e invii; non crea candidature di prova.
- Le copertine WebP sono derivate dagli originali (420/780 px, banner 1050 px), che restano ai loro URL come fallback. Le favicon PNG hanno le dimensioni dichiarate, mantenendo i nomi pubblici.

## Pubblicazione: sorgente GitHub Pages ancora invariata

Il [workflow di pubblicazione](.github/workflows/coach-pages-release.yml) controlla la sorgente corrente tramite l'API GitHub Pages. Da branch (`legacy`) non può pubblicare; il controllo normale della qualità continua separatamente. Dalla scheda Actions, il parametro `dry_run` esegue i test e crea il pacchetto senza pubblicarlo. Prima di attivarlo, un amministratore deve controllare in **Settings → Pages** la sorgente corrente, il dominio `www.coachcucchiara.it` e HTTPS, annotare l'ultimo commit servito e verificare il flusso su uno staging. Solo dopo si imposta GitHub Actions come sorgente e si lancia il workflow da `main` senza `dry_run`, senza modificare il DNS e conservando il dominio nelle impostazioni. Non basta il file `CNAME` per configurare il dominio nel nuovo flusso.

Dopo il passaggio, verificare home, candidatura, libero accesso al modulo senza inviarlo, sitemap, dominio e HTTPS. Il workflow rifiuta di pubblicare se dominio o HTTPS non corrispondono. Se non funziona, ripristinare **Deploy from a branch → main / (root)**, lasciare invariato il dominio e, se necessario, ripristinare il commit precedente con un revert. Prima della migrazione i test segnalano problemi, ma non bloccano ancora il deploy.
