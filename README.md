# Does Light Influence Sleep?

Preliminary Senior Capstone Project (STM 403-01/02) at Gallaudet University by Keanu Herzig Wilcox and Maxwell Harris.

## Live Static Site
Published via GitHub Pages (HTML, CSS, vanilla JS). Because GitHub Pages hosts static files only, the waitlist and draft feedback forms show a safe notice on the static site until connected to an external form endpoint (such as Formspree or Google Forms).

## Local MariaDB Setup (Optional Full-Stack Demo)
To run the site locally with MariaDB persistence for the waitlist and draft feedback forms:

1. Start MariaDB and apply `schema.sql`:
   ```zsh
   brew services start mariadb
   mariadb < schema.sql
   ```
2. Create a `.env` file with your MariaDB credentials (`PORT`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`).
3. Install dependencies and start the server:
   ```zsh
   npm install
   npm start
   ```
