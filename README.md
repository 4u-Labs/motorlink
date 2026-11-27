# MotorLink

**PT-BR** · Gestão de oficinas para carros, motos, bicicletas e patinetes, com tipo de veículo e motorização independentes. Interface PT/EN, ordens de serviço, inspeção, orçamento, estoque, agenda e recebimentos manuais. PHP, SQLite e JavaScript sem framework.

**EN** · Workshop management for cars, motorcycles, bicycles and scooters, with independent vehicle type and powertrain. PT/EN interface, work orders, inspections, estimates, inventory, appointments and manual payment records. PHP, SQLite and framework-free JavaScript.

## Estado / Status

Criado no checkout local em `/home/fabiano/public_html/app/motor/`. Este arquivo não comprova publicação na VPS, GitHub, blog ou loja; essas etapas exigem validação própria.

Created in the local checkout at `/home/fabiano/public_html/app/motor/`. This file does not establish deployment to the VPS, GitHub, blog or app store; each needs its own verification.

## Executar / Run

Requisitos: PHP 8.3 com `pdo_sqlite`, `sqlite3` e `curl`; Node.js para os testes de domínio. Os modos local e demonstração não exigem uma conta.

Requirements: PHP 8.3 with `pdo_sqlite`, `sqlite3` and `curl`; Node.js for domain tests. Local and demo modes do not require an account.

```bash
cd /home/fabiano/public_html/app/motor
php -S 127.0.0.1:8098 -t . router.php
```

Abra / Open [http://127.0.0.1:8098](http://127.0.0.1:8098).

O servidor embutido é apenas para desenvolvimento. A PWA exige HTTPS em produção; `localhost`/`127.0.0.1` são contextos de desenvolvimento. Não use `file://`, pois módulos, armazenamento e service worker precisam de uma origem HTTP apropriada.

The built-in server is for development only. The PWA requires HTTPS in production; `localhost`/`127.0.0.1` are development contexts. Do not use `file://`: modules, storage and the service worker require a suitable HTTP origin.

## Modos de trabalho / Work modes

| Modo / Mode | Dados / Records | Conexão / Connection |
| --- | --- | --- |
| Demonstração / Demo | Fictícios e isolados no navegador / Fictional and isolated in the browser | Offline após o primeiro carregamento / Offline after the first load |
| Local | Espaço vazio no navegador, sem sincronização automática / Empty browser workspace, no automatic sync | Offline após o primeiro carregamento / Offline after the first load |
| Nuvem / Cloud | Espaço privado por identidade Google, no servidor / Private server workspace per Google identity | Necessária para entrar, ler e salvar / Required to sign in, load and save |

Trocar de modo não transfere registros. Backups JSON podem conter dados pessoais e fotografias e não são criptografados pelo aplicativo. A importação confirmada substitui o espaço selecionado; não mescla cadastros. Faça uma exportação antes.

Switching modes does not transfer records. JSON backups can contain personal records and photos and are not encrypted by the app. Confirmed import replaces the selected workspace; it does not merge records. Export a copy first.

## Nuvem e identidade / Cloud and identity

- O login exige token Google válido verificado no servidor antes de consultar o hub compartilhado. Não há novo cadastro de senhas, usuários ou créditos no MotorLink.
- A autenticação reutiliza o hub 4u-Labs. O endpoint ativo identificado para esta versão é `https://4u.ia.br/app/office/keepai/api/auth.php`; o caminho legado `/app/keepai/` não deve ser presumido disponível.
- Consulte `.env.example` e a configuração em `api/` para os nomes efetivamente suportados de variáveis de ambiente. Variáveis devem ser fornecidas ao processo PHP; não presuma leitura automática de um arquivo `.env`.
- Configure o diretório privado de dados **fora da raiz pública**. O padrão de infraestrutura é `/home/fabiano/private/motor/`. O processo PHP precisa de permissão de escrita; mantenha diretório e banco restritos ao usuário do serviço.
- A origem de produção precisa estar autorizada no cliente Google Identity Services da plataforma. Um login real depende dessa configuração, da conta e da disponibilidade de Google/hub.
- Os nomes de técnicos são etiquetas operacionais. Esta versão tem um proprietário autenticado por espaço, sem contas separadas de funcionários.
- Gravações usam versão para detectar conflitos entre abas ou dispositivos. Não repita uma gravação conflitante sobrescrevendo a versão mais recente sem revisão.

English:

- Sign-in requires a valid Google token verified on the server before calling the shared hub. MotorLink does not create a separate password, user or credit registry.
- Authentication reuses the 4u-Labs hub. The active endpoint identified for this release is `https://4u.ia.br/app/office/keepai/api/auth.php`; do not assume the legacy `/app/keepai/` path is available.
- See `.env.example` and the code in `api/` for supported environment variable names. Supply variables to the PHP process; do not assume `.env` files are loaded automatically.
- Place private data **outside the public document root**. The infrastructure default is `/home/fabiano/private/motor/`. The PHP service user needs write access; restrict the directory and database to that user.
- The production origin must be authorized for the platform’s Google Identity Services client. Real sign-in depends on that setup, an account and Google/hub availability.
- Technician names are operational labels. This version has one authenticated owner per workspace, without separate employee accounts.
- Writes use a version number to detect conflicts between tabs or devices. Review conflicts before attempting to replace a newer version.

## Testar / Test

```bash
node --test tests/*.test.mjs
php tests/api_test.php
find api -name '*.php' -print0 | xargs -0 -n1 php -l
php -l router.php
node --check app.js
node --check domain.mjs
node --check i18n.mjs
node --check demo.mjs
node --check docs.js
node --check sw.js
```

Os testes de API devem usar bancos temporários isolados e não dados de clientes. Valide também no navegador: criar cliente e veículo, abrir uma OS, inspeção e orçamento, aprovação, reserva de peças, recebimento, exportar/importar, PT/EN, telas de 360px e cache offline. Login Google deve ser confirmado com um fluxo real antes de alegar autenticação concluída em produção.

API tests must use isolated temporary databases, not customer records. Also check in the browser: customer and vehicle creation, work-order intake, inspection and estimate, approval, stock usage, payment, export/import, PT/EN, 360px layout and offline caching. Verify an actual Google flow before claiming production authentication is complete.

## PWA e cache / PWA and cache

`sw.js` usa uma allowlist de arquivos públicos e estratégia network-first. Não intercepta requisições não GET, outros domínios, URLs com query string, cabeçalho Authorization ou caminhos fora da lista. APIs e dados privados não são guardados no cache. A limpeza se limita a caches com prefixo `motorlink-`.

`sw.js` uses a public-file allowlist and a network-first strategy. Non-GET requests, external origins, query-string URLs, Authorization headers and paths outside the allowlist are not intercepted. APIs and private records are not cached. Cleanup is restricted to cache names beginning with `motorlink-`.

Ao alterar a lista ou os arquivos do shell em uma nova versão, atualize o identificador do cache e confira atualização e uso offline. A instalação é uma conveniência de acesso; não substitui backups.

When changing shell files in a release, update the cache identifier and check updates and offline operation. Installation is an access convenience; it does not replace backups.

## Limites da versão / Release boundaries

Bateria, quilometragem, inspeções, aprovação do cliente e recebimentos são informações registradas pela oficina. Não há leitura de BMS/OBD, diagnóstico automático por IA, emissão fiscal, liquidação bancária, assinatura certificada ou portal público do cliente. A ordem pode ser impressa ou salva como PDF usando o navegador. Os profissionais continuam responsáveis pelo diagnóstico, pela segurança e pela execução do reparo.

Battery data, mileage, inspections, customer approval and payments are workshop-entered records. This version does not read BMS/OBD, perform AI diagnostics, issue tax invoices, settle bank payments, provide certified signatures or provide a public customer portal. Orders can be printed or saved as PDFs using the browser. Professionals remain responsible for diagnosis, safety and repair execution.

## Documentação e contatos / Documentation and contacts

- [Ajuda / Help](help.html)
- [Privacidade / Privacy](privacy.html)
- [Termos / Terms](terms.html)
- [Portal 4U](https://4u.ia.br/)
- [GitHub 4u-Labs](https://github.com/4u-Labs)
- [Apoio / Support](https://www.paypal.com/ncp/payment/L7YRCS984T33N)
- Contato / Contact: contato@4u.ia.br

Ícone fornecido pelo usuário e preservado nos assets do projeto. Não inclua `.env`, bancos, backups, credenciais ou registros reais em commits. Consulte a licença efetivamente presente no projeto antes de redistribuir o código; este README não concede uma licença por si só.

The user-supplied icon is preserved in the project assets. Do not commit `.env`, databases, backups, credentials or real records. Check the license actually present in the project before redistributing code; this README does not grant a license on its own.
