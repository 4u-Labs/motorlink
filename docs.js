const PAGES = {
  help: {
    pt: {
      title: 'Uma oficina organizada, do recebimento à entrega.',
      intro: 'Guia do MotorLink para carros, motos, bicicletas e patinetes. Cadastre o veículo, acompanhe o serviço e mantenha o histórico da oficina em um só lugar.',
      sections: [
        ['Escolha onde trabalhar', [
          'Demonstração: experimente com registros fictícios, separados dos seus dados. As alterações ficam apenas neste navegador.',
          'Modo local: comece uma oficina vazia e trabalhe neste dispositivo, inclusive sem conexão depois do primeiro carregamento. Os dados pertencem a este navegador e perfil; não são sincronizados automaticamente.',
          'Nuvem: entre com Google para abrir o espaço privado associado à sua identidade na plataforma 4u-Labs. A conexão é necessária para entrar e salvar. A autenticação não cria outro cadastro de usuários ou créditos.',
          'Trocar de modo não transfere cadastros nem importa a demonstração. Use exportar e importar, conscientemente, se quiser levar uma cópia para outro espaço.'
        ]],
        ['Configure a oficina e faça o primeiro cadastro', [
          'Em Configurações, preencha nome, contato e endereço da oficina. Cadastre os nomes dos técnicos para organizar a distribuição dos serviços. Esses nomes são etiquetas de atribuição; não representam contas de acesso de funcionários.',
          'Em Clientes, registre nome e os dados de contato necessários. Documento e observações são opcionais. Evite incluir informações pessoais que não sejam úteis ao atendimento.',
          'Em Veículos, associe o cliente e escolha o tipo e a motorização separadamente. Uma bicicleta pode ser elétrica ou sem motor; um carro pode ser a combustão, elétrico ou híbrido. Informe placa ou número de série, modelo e quilometragem, quando aplicável.',
          'Nos veículos elétricos, número de série da bateria, tensão, capacidade e saúde são registros manuais. O MotorLink não lê BMS, scanner OBD ou controladores do veículo.'
        ]],
        ['Abra e acompanhe a ordem de serviço', [
          'Crie uma OS, selecione cliente e veículo, descreva o relato do cliente e defina previsão, prioridade e técnico. Registre a quilometragem de entrada e observações para documentar o recebimento.',
          'O quadro acompanha as etapas Recebido, Diagnóstico, Aprovação, Em reparo, Pronto e Entregue. O cancelamento preserva o registro. Confira o veículo e o orçamento antes de avançar uma etapa.',
          'Na inspeção, marque os itens como OK, Atenção ou Urgente e escreva o que foi observado. Fotografias e anotações documentam o serviço; não substituem diagnóstico técnico nem procedimentos de segurança do fabricante.',
          'A linha do tempo registra as movimentações da ordem. Ordens entregues ou canceladas devem permanecer no histórico; confira todos os dados antes de encerrar.'
        ]],
        ['Monte o orçamento e registre a aprovação', [
          'Adicione serviços e peças com descrição, quantidade e valor unitário. O total considera os itens e o desconto informado. Os valores monetários da interface usam real brasileiro.',
          'A aprovação é registrada pela oficina após o contato com o cliente. Imprima ou salve a ordem como PDF para compartilhar pelo canal escolhido. A primeira versão não disponibiliza um portal público de aprovação nem assinatura digital com validade certificada.',
          'Antes de iniciar um reparo, confira a aprovação e as peças disponíveis. O orçamento e a OS não são notas fiscais nem comprovantes automáticos de pagamento.'
        ]],
        ['Controle as peças e o estoque', [
          'Em Estoque, cadastre código, descrição, fornecedor, saldo inicial, estoque mínimo, custo e preço. Use unidades coerentes: uma peça, um litro ou outra unidade definida pela oficina.',
          'O saldo disponível é calculado a partir do estoque cadastrado e das peças das ordens em reparo, prontas ou entregues. Ordens em aprovação ainda não comprometem o saldo. Cancelar uma ordem libera suas peças no cálculo.',
          'Ao corrigir o estoque-base, considere os consumos já registrados. O sistema impede um saldo negativo na gravação, mas o inventário físico e a conferência de recebimentos continuam sob responsabilidade da oficina.',
          'Não exclua um item usado no histórico. Ajuste seu cadastro e mantenha as referências das ordens existentes.'
        ]],
        ['Agenda, recebimentos e fechamento', [
          'Use a Agenda para reservar data e horário, associar cliente e veículo, descrever o serviço e atribuir um técnico. Atualize o compromisso quando for concluído ou cancelado.',
          'Em Financeiro, registre os recebimentos de uma OS e o meio usado. Dinheiro, Pix e cartão são registros manuais: o aplicativo não movimenta contas bancárias nem confirma transferências com um provedor de pagamentos.',
          'Confira os valores em aberto antes da entrega. Um registro financeiro no MotorLink não substitui o comprovante da instituição financeira, a conciliação contábil ou a emissão fiscal.'
        ]],
        ['Faça backups e evite conflitos', [
          'Exporte o backup JSON em Configurações e guarde-o em um local privado. Ele pode conter dados de clientes, documentos, veículos, fotos, ordens e valores. O arquivo não é criptografado pelo aplicativo.',
          'Antes de importar, confira a origem e exporte o espaço atual. A importação substitui os dados do espaço selecionado após confirmação; não é uma mesclagem entre cadastros. Arquivos incompatíveis ou com referências inválidas são rejeitados.',
          'No modo local, limpar os dados do navegador, usar outro perfil ou perder o dispositivo pode apagar o acesso aos registros. A instalação como PWA não substitui o backup.',
          'Na nuvem, uma alteração simultânea em outra aba ou dispositivo pode gerar conflito de versão. Preserve uma cópia do trabalho antes de recarregar; o sistema não deve sobrescrever silenciosamente uma versão mais recente.'
        ]],
        ['Instale e use sem conexão', [
          'Use o botão Instalar do aplicativo. No Chrome ou Edge, confirme a instalação quando o navegador oferecer essa opção. No Android, o menu do navegador também pode mostrar Instalar app ou Adicionar à tela inicial.',
          'No Safari do iPhone ou iPad, toque em Compartilhar e depois em Adicionar à Tela de Início. No computador, procure o ícone de instalação na barra de endereço ou no menu do navegador.',
          'Abra o app uma vez com conexão para carregar os arquivos. O modo local e a demonstração podem funcionar sem internet. Login Google e dados na nuvem exigem conexão; dados privados das APIs não entram no cache offline.',
          'Se a instalação não for oferecida, use uma versão atual de um navegador compatível e uma conexão HTTPS, ou continue acessando pelo navegador.'
        ]]
      ]
    },
    en: {
      title: 'An organized workshop, from intake to handover.',
      intro: 'The MotorLink guide for cars, motorcycles, bicycles and scooters. Register the vehicle, track the work and keep workshop history in one place.',
      sections: [
        ['Choose where to work', [
          'Demo: explore fictional records, isolated from your own data. Changes stay in this browser.',
          'Local mode: start an empty workshop on this device. After the first load, it can also work offline. Records belong to this browser and profile and do not automatically sync.',
          'Cloud: sign in with Google to open the private workspace associated with your identity on the 4u-Labs platform. Signing in and saving require a connection. Authentication does not create another user or credit registry.',
          'Switching modes does not transfer records or import the demo. Use export and import deliberately to move a copy into another workspace.'
        ]],
        ['Set up the workshop and your first records', [
          'In Settings, enter the workshop name, contact information and address. Add technician names to organize assignments. These names are assignment labels; they are not employee sign-in accounts.',
          'In Customers, enter a name and the contact details needed for service. Identification and notes are optional. Avoid recording personal information that is not useful for the job.',
          'In Vehicles, select a customer and choose vehicle type and powertrain separately. A bicycle can be electric or human-powered; a car can be combustion, electric or hybrid. Add a license plate or serial number, model and mileage where relevant.',
          'Battery serial, voltage, capacity and health are manually entered records. MotorLink does not read a vehicle BMS, OBD scanner or controller.'
        ]],
        ['Create and track a work order', [
          'Create a work order, select customer and vehicle, describe the reported concern and assign a due date, priority and technician. Record intake mileage and notes to document the handover.',
          'The board follows Received, Diagnosis, Approval, In repair, Ready and Delivered. Cancellation preserves the record. Check the vehicle and estimate before moving to the next stage.',
          'During inspection, mark items as OK, Attention or Urgent and write down observations. Photographs and notes document the work; they do not replace a technical diagnosis or manufacturer safety procedures.',
          'The timeline records work-order changes. Delivered and cancelled orders should remain in the history. Check all information before closing an order.'
        ]],
        ['Build the estimate and record approval', [
          'Add labor and parts with a description, quantity and unit price. The total includes the line items and any discount. Monetary amounts are displayed in Brazilian real.',
          'The workshop records approval after contacting the customer. Print the order or save it as a PDF to share through your preferred channel. This first version does not provide a public approval portal or a certified digital signature.',
          'Before starting a repair, check approval and parts availability. An estimate or work order is not a tax invoice or automatic proof of payment.'
        ]],
        ['Manage parts and stock', [
          'In Inventory, enter SKU, description, supplier, opening stock, minimum level, cost and sale price. Use consistent units for each item, such as one part or one liter.',
          'Available stock is calculated from the registered stock and parts on orders in repair, ready or delivered. Orders awaiting approval do not yet consume stock. Cancelling an order releases its parts in the calculation.',
          'When correcting the base stock, account for consumption already registered. The app rejects a negative balance when saving, but physical inventory counts and goods-receipt checks remain the workshop’s responsibility.',
          'Do not delete items referenced in the history. Update their records while preserving existing work-order references.'
        ]],
        ['Appointments, payments and completion', [
          'Use the Schedule to reserve a date and time, select customer and vehicle, describe the work and assign a technician. Update appointments when completed or cancelled.',
          'In Finance, record payments for a work order and the payment method. Cash, Pix and card entries are manual records: the app does not move money or verify transfers through a payment provider.',
          'Check outstanding amounts before handover. A MotorLink financial entry does not replace a bank receipt, accounting reconciliation or tax document.'
        ]],
        ['Back up records and avoid conflicts', [
          'Export a JSON backup in Settings and keep it in a private location. It may contain customer details, identification, vehicles, photos, orders and amounts. The app does not encrypt this file.',
          'Before importing, check the source and export your current workspace. After confirmation, import replaces data in the selected workspace; it does not merge records. Incompatible files or invalid references are rejected.',
          'In local mode, clearing browser data, using a different profile or losing the device can remove access to records. Installing the PWA does not replace backups.',
          'In cloud mode, an edit in another tab or device may cause a version conflict. Preserve a copy of your work before reloading; the app must not silently overwrite a newer version.'
        ]],
        ['Install and work offline', [
          'Use the app’s Install button. In Chrome or Edge, confirm installation when offered. On Android, the browser menu may also offer Install app or Add to Home screen.',
          'In Safari on iPhone or iPad, choose Share and then Add to Home Screen. On a computer, look for an install icon in the address bar or browser menu.',
          'Open the app once while connected to load its files. Local and demo modes can work without internet. Google sign-in and cloud records require a connection; private API responses are never placed in the offline cache.',
          'If installation is unavailable, use a current compatible browser over HTTPS, or continue using the website in your browser.'
        ]]
      ]
    }
  },
  privacy: {
    pt: {
      title: 'Privacidade com clareza sobre seus dados.',
      intro: 'Esta página explica os dados usados pelo MotorLink e a diferença entre trabalhar neste dispositivo e usar um espaço na nuvem.',
      sections: [
        ['Responsável e contato', [
          'O MotorLink é um aplicativo de gestão de oficinas do ecossistema 4u-Labs, desenvolvido por Fabiano Braga. Para questões sobre o aplicativo e esta política, escreva para contato@4u.ia.br.',
          'A oficina que cadastra clientes é responsável por definir a finalidade do tratamento, a base legal aplicável, os acessos e o prazo de retenção desses dados. Cadastre somente o necessário ao serviço e informe seus clientes sobre esse uso.'
        ]],
        ['Dados registrados pela oficina', [
          'Os cadastros podem incluir nome, telefone, e-mail, documento, informações de veículos e componentes, fotos, observações, agendamentos, ordens de serviço, orçamentos e registros de recebimentos.',
          'Fotos e observações são opcionais e podem conter informações pessoais. Não registre senhas, dados de cartão, informações médicas ou outras informações sensíveis sem necessidade e fundamento adequados.',
          'O aplicativo não consulta automaticamente veículos, bases governamentais, scanners ou baterias e não captura geolocalização de forma contínua.'
        ]],
        ['Modo local e demonstração', [
          'No modo local, os registros ficam no armazenamento do navegador deste dispositivo. A demonstração usa um espaço separado com dados fictícios. O MotorLink não envia esses registros ao servidor apenas por abrir ou trocar o modo de trabalho.',
          'A preferência de idioma e os dados de cada modo local são persistidos no navegador. Os arquivos públicos do aplicativo podem ser armazenados em cache pelo service worker para uso offline.',
          'O armazenamento local e os backups JSON não têm criptografia própria do aplicativo. Pessoas com acesso ao dispositivo, perfil do navegador ou arquivo exportado podem acessar esses dados. Limpar o armazenamento pode apagá-los.'
        ]],
        ['Login Google e espaço na nuvem', [
          'A entrada com Google utiliza o serviço de identidade do Google e o hub de autenticação da 4u-Labs. A identidade é verificada no servidor. Nome e e-mail identificam a conta; o aplicativo não recebe sua senha do Google.',
          'O MotorLink mantém uma sessão em cookie HttpOnly e SameSite. Esse cookie permite identificar o espaço de trabalho e proteger operações de gravação. A comunicação com o servidor em produção deve usar HTTPS.',
          'Os registros na nuvem ficam em um banco privado fora da pasta pública do site, separados por proprietário autenticado. A versão inicial não fornece contas independentes para funcionários nem acesso público aos registros.',
          'Os registros locais ou de demonstração não são enviados automaticamente à nuvem. A importação de um backup no espaço da nuvem é uma ação deliberada da pessoa autenticada.'
        ]],
        ['Terceiros, pagamentos e recursos externos', [
          'O Google é acionado para autenticação quando você escolhe entrar. A infraestrutura 4u-Labs hospeda o aplicativo e, no modo nuvem, armazena os registros. Os serviços envolvidos podem tratar dados técnicos conforme suas próprias políticas.',
          'O aplicativo não envia o conteúdo das ordens para uma IA nem executa diagnóstico remoto de veículos nesta versão. Não há integração automática de cobrança bancária: os recebimentos exibidos são registros manuais da oficina.',
          'Links para comunidade, suporte, GitHub e PayPal levam a serviços externos. A política do serviço de destino se aplica depois que você o acessa. Apoio por PayPal não constitui pagamento de uma OS.'
        ]],
        ['Retenção, exportação e exclusão', [
          'A oficina deve definir por quanto tempo conservar cadastros e documentos, considerando suas obrigações e a finalidade do atendimento. A aplicação não promete exclusão automática em um prazo fixo.',
          'Use a exportação JSON para obter uma cópia dos dados do espaço selecionado. Guarde a cópia com cuidado e exclua-a quando não for mais necessária. Limpar os dados locais do navegador não exclui registros já salvos na nuvem.',
          'Para solicitar informações ou exclusão dos registros da nuvem, contate contato@4u.ia.br pela conta responsável e informe o espaço envolvido. A identidade e eventuais obrigações de retenção precisam ser verificadas antes de atender à solicitação.',
          'Solicitações de clientes sobre registros de uma oficina devem ser encaminhadas à própria oficina. O suporte pode orientar o responsável sobre como localizar e exportar seus dados.'
        ]],
        ['Segurança e atualizações desta política', [
          'Controle o acesso ao computador e à conta Google, mantenha navegador e sistema atualizados e evite dispositivos compartilhados para dados de clientes. Saia da conta ao terminar uma sessão na nuvem.',
          'Não compartilhe backups, fotos ou PDFs de clientes em links públicos. Confira o destinatário antes de enviar qualquer documento. Nenhum armazenamento elimina todos os riscos de acesso indevido ou perda.',
          'Esta política corresponde à versão inicial do MotorLink. Mudanças nas integrações ou no tratamento de dados exigem revisão deste texto.'
        ]]
      ]
    },
    en: {
      title: 'A clear view of your data and privacy.',
      intro: 'This page explains how MotorLink handles data and the difference between working on this device and using a cloud workspace.',
      sections: [
        ['Responsibility and contact', [
          'MotorLink is a workshop management app in the 4u-Labs ecosystem, developed by Fabiano Braga. For questions about the app or this policy, contact contato@4u.ia.br.',
          'A workshop entering customer records is responsible for determining the purpose, applicable legal basis, access rules and retention period for those records. Record only what is needed for service and inform customers about this use.'
        ]],
        ['Records entered by the workshop', [
          'Records may include names, phone numbers, email addresses, identification, vehicle and component details, photographs, notes, appointments, work orders, estimates and payment entries.',
          'Photographs and notes are optional and may contain personal information. Do not enter passwords, card details, medical information or other sensitive data without an appropriate need and basis.',
          'The app does not automatically query vehicles, government registries, scanners or batteries, and does not continuously collect location data.'
        ]],
        ['Local and demo modes', [
          'In local mode, records are stored in this device’s browser. The demo uses a separate space with fictional data. Opening the app or switching modes does not automatically send these records to the server.',
          'The language preference and records for each local mode are persisted in browser storage. Public application files may be cached by the service worker for offline use.',
          'Local storage and JSON backups are not encrypted by the application. Someone with access to the device, browser profile or exported file may access those records. Clearing browser storage may erase them.'
        ]],
        ['Google sign-in and cloud workspace', [
          'Google sign-in uses Google’s identity service and the 4u-Labs authentication hub. Identity is verified on the server. A name and email identify the account; the app does not receive your Google password.',
          'MotorLink maintains a session through an HttpOnly, SameSite cookie. This cookie identifies the workspace and helps protect writes. Production communication with the server must use HTTPS.',
          'Cloud records are kept in a private database outside the public website directory, scoped to the authenticated owner. This first version does not offer independent employee accounts or public access to records.',
          'Local and demo records are not automatically uploaded to the cloud. Importing a backup into the cloud workspace is a deliberate action by the authenticated person.'
        ]],
        ['Third parties, payments and external resources', [
          'Google is contacted for authentication when you choose to sign in. The 4u-Labs infrastructure hosts the application and stores cloud-mode records. These services may process technical data under their own policies.',
          'This version does not send work-order content to an AI service or perform remote vehicle diagnostics. It does not integrate automatic bank charging: displayed payments are manual workshop entries.',
          'Community, support, GitHub and PayPal links lead to external services. The destination’s policy applies after you open it. A PayPal support donation is not payment for a work order.'
        ]],
        ['Retention, export and deletion', [
          'The workshop should determine how long to retain records and documents, considering its obligations and the purpose of service. The application does not promise automatic deletion after a fixed period.',
          'Use JSON export to obtain a copy of the selected workspace. Store the copy carefully and delete it when no longer needed. Clearing local browser data does not delete records already saved in the cloud.',
          'For information about or deletion of cloud records, contact contato@4u.ia.br from the responsible account and identify the workspace. Identity and any retention obligations must be checked before fulfilling the request.',
          'Customer requests about records held by a workshop should be directed to that workshop. Support can guide the responsible person in locating and exporting their data.'
        ]],
        ['Security and policy updates', [
          'Control access to the device and Google account, keep your browser and operating system updated, and avoid shared devices for customer records. Sign out when finishing a cloud session.',
          'Do not share customer backups, photographs or PDFs through public links. Check the recipient before sending documents. No storage system eliminates all risk of unauthorized access or loss.',
          'This policy describes the initial MotorLink release. Changes to integrations or data processing require this text to be reviewed.'
        ]]
      ]
    }
  },
  terms: {
    pt: {
      title: 'Termos de uso do MotorLink.',
      intro: 'Condições para usar os recursos de organização de oficinas, cadastro, inspeção e controle de serviços do aplicativo.',
      sections: [
        ['Uso e finalidade', [
          'O MotorLink é uma ferramenta de organização de oficinas e seus registros operacionais. Ao usá-lo, utilize apenas dados e conteúdos que você esteja autorizado a tratar e respeite a legislação aplicável e os direitos de seus clientes.',
          'A aplicação permite organizar serviços de diferentes tipos de veículos e motorizações. A presença de um campo ou checklist não significa que o aplicativo esteja certificado para reparar, inspecionar ou diagnosticar determinado equipamento.'
        ]],
        ['Responsabilidade pelos registros e serviços', [
          'A oficina é responsável por conferir cadastros, preços, estoque, relatos, inspeções, aprovações e pagamentos antes de tomar decisões ou entregar um veículo. Registros manuais devem refletir o que foi observado e combinado com o cliente.',
          'O diagnóstico, a execução e a segurança do reparo dependem de profissionais habilitados, ferramentas adequadas e dos procedimentos do fabricante. Isso inclui os cuidados específicos com alta tensão, baterias, sistemas de combustão e dispositivos de segurança.',
          'O MotorLink não substitui scanner, BMS, instrumentação, treinamento, laudo profissional exigido por norma ou análise presencial. Não há promessa de diagnóstico automático ou prevenção de todos os defeitos.'
        ]],
        ['Orçamentos, aprovações e recebimentos', [
          'Orçamentos e ordens de serviço são documentos operacionais. A oficina deve obter e preservar a autorização do cliente pelos meios adequados. A aprovação registrada no aplicativo é uma anotação da oficina, e não uma assinatura digital certificada.',
          'Os recebimentos são lançamentos manuais e não demonstram, por si só, que houve liquidação bancária. O aplicativo não emite nota fiscal, calcula todas as obrigações tributárias nem substitui software contábil ou fiscal.',
          'A impressão ou o PDF deve ser conferido antes de envio. O compartilhamento de documentos é feito por você e deve respeitar a privacidade de todas as pessoas envolvidas.'
        ]],
        ['Acesso, dados e continuidade', [
          'O modo local depende do armazenamento do navegador. O modo nuvem depende de conexão, autenticação Google e disponibilidade dos serviços da plataforma. Os dados de cada modo são separados, sem migração automática.',
          'Mantenha backups regulares e proteja o dispositivo e a conta. Confira o modo ativo antes de importar um arquivo, pois a importação confirmada substitui os dados daquele espaço.',
          'Podem ocorrer manutenção, falhas, alterações de recursos ou interrupções. A aplicação é disponibilizada sem promessa de disponibilidade contínua ou adequação a toda necessidade operacional. Os direitos assegurados pela legislação aplicável permanecem preservados.'
        ]],
        ['Uso permitido e propriedade intelectual', [
          'Não use o aplicativo para acesso indevido a dados, fraude, armazenamento ilícito, envio de conteúdo malicioso ou tentativa de contornar controles de autenticação. Não inclua conteúdo de terceiros sem autorização.',
          'Os registros inseridos pela oficina permanecem sob sua responsabilidade e não são transferidos à 4u-Labs como propriedade. A marca MotorLink, os elementos de identidade e o software são protegidos conforme a legislação e eventuais licenças publicadas no repositório oficial.',
          'A disponibilidade de código em um repositório não implica, por si só, concessão de uma licença específica. Consulte a licença efetivamente incluída no projeto antes de redistribuir ou reutilizar o software.'
        ]],
        ['Contato e revisão', [
          'Dúvidas, falhas ou solicitações sobre os termos podem ser encaminhadas para contato@4u.ia.br. Inclua uma descrição do problema sem enviar senhas, credenciais ou dados pessoais desnecessários.',
          'Estes termos acompanham a primeira versão do MotorLink e podem ser atualizados quando a aplicação mudar. Leia também a política de privacidade, que detalha os modos de armazenamento e os dados tratados.'
        ]]
      ]
    },
    en: {
      title: 'MotorLink terms of use.',
      intro: 'Conditions for using the application’s workshop organization, records, inspections and service management features.',
      sections: [
        ['Use and purpose', [
          'MotorLink is a tool for organizing workshop operations and records. Only use data and content you are authorized to process, and respect applicable law and your customers’ rights.',
          'The app supports records for different vehicle types and powertrains. The presence of a field or checklist does not mean the software is certified to repair, inspect or diagnose a particular piece of equipment.'
        ]],
        ['Responsibility for records and repairs', [
          'The workshop is responsible for checking records, prices, stock, concerns, inspections, approvals and payments before making decisions or handing over a vehicle. Manual entries should reflect observations and the agreement with the customer.',
          'Diagnosis, execution and repair safety depend on qualified professionals, suitable tools and manufacturer procedures. This includes specific precautions for high voltage, batteries, combustion systems and safety devices.',
          'MotorLink does not replace a scanner, BMS, instrumentation, training, a professional report required by regulation or an in-person assessment. It does not promise automatic diagnosis or prevention of every fault.'
        ]],
        ['Estimates, approvals and payments', [
          'Estimates and work orders are operational documents. The workshop must obtain and retain customer authorization through appropriate means. Approval entered in the app is a workshop record, not a certified digital signature.',
          'Payments are manual entries and do not, on their own, establish bank settlement. The app does not issue tax invoices, calculate all tax obligations or replace accounting or tax software.',
          'Check printed documents or PDFs before sending them. You control document sharing and must respect the privacy of everyone involved.'
        ]],
        ['Access, records and continuity', [
          'Local mode relies on browser storage. Cloud mode relies on a connection, Google sign-in and platform service availability. Records are separate in each mode, with no automatic migration.',
          'Keep regular backups and protect your device and account. Check the active mode before importing a file: confirmed import replaces the data in that workspace.',
          'Maintenance, failures, feature changes or interruptions may occur. The application is provided without a promise of uninterrupted availability or suitability for every operational need. Rights granted by applicable law remain unaffected.'
        ]],
        ['Acceptable use and intellectual property', [
          'Do not use the app for unauthorized data access, fraud, unlawful storage, malicious content or attempts to bypass authentication controls. Do not include third-party content without authorization.',
          'Records entered by the workshop remain its responsibility and are not transferred to 4u-Labs as property. The MotorLink brand, identity elements and software are protected under applicable law and any licenses published in the official repository.',
          'Making source code available in a repository does not itself grant a particular license. Check the license actually included in the project before redistributing or reusing the software.'
        ]],
        ['Contact and revision', [
          'Send questions, issues or requests about these terms to contato@4u.ia.br. Describe the problem without including passwords, credentials or unnecessary personal information.',
          'These terms accompany the first MotorLink release and may be updated as the application changes. Also read the privacy policy for details on storage modes and data processing.'
        ]]
      ]
    }
  }
};
const UI = {
  pt: {back:'Abrir aplicativo',help:'Ajuda',privacy:'Privacidade',terms:'Termos',guide:'Central de ajuda',policy:'Política de privacidade',conditions:'Termos de uso',contents:'Nesta página',updated:'Versão inicial · Atualizado em 26 de novembro de 2026',footer:'4u-Labs — Aplicativos, suporte e comunidade',footerIntro:'Ferramentas, código e canais oficiais do ecossistema 4u-Labs.',support:'Apoiar o projeto pelo PayPal',rights:'MotorLink · Fabiano Braga · 4u-Labs',portal:'Portal 4U',store:'Loja de Apps',central:'Central de Ajuda',about:'Sobre 4U',blog:'Blog Dev'},
  en: {back:'Open application',help:'Help',privacy:'Privacy',terms:'Terms',guide:'Help center',policy:'Privacy policy',conditions:'Terms of use',contents:'On this page',updated:'Initial release · Updated November 26, 2026',footer:'4u-Labs — Apps, support and community',footerIntro:'Tools, source code and official channels from the 4u-Labs ecosystem.',support:'Support the project on PayPal',rights:'MotorLink · Fabiano Braga · 4u-Labs',portal:'4U Portal',store:'App Store',central:'Help Center',about:'About 4U',blog:'Dev Blog'}
};
const LINKS = [
  ['portal','https://4u.ia.br/'], ['store','https://4u.ia.br/loja/index.php'],
  ['central','https://4u.ia.br/suporte.html'], ['about','https://4u.ia.br/sobre.html'],
  ['terms','https://4u.ia.br/termos.html'], ['privacy','https://4u.ia.br/politica.html'],
  ['GitHub','https://github.com/4u-Labs'], ['blog','https://4u-labs.github.io/'],
  ['AlternativeTo','https://alternativeto.net/user/4u-ia-br/added/'],
  ['YouTube','https://www.youtube.com/@fbr4g4'], ['Instagram','https://www.instagram.com/fbr4g4/'],
  ['Facebook','https://www.facebook.com/fbr4g4/'], ['X / Twitter','https://x.com/fbr4g4'],
  ['LinkedIn','https://www.linkedin.com/in/fbr4g4/']
];
const page = Object.hasOwn(PAGES, document.body.dataset.page) ? document.body.dataset.page : 'help';
let language = 'pt';
try { language = localStorage.getItem('motorlink.lang')?.startsWith('en') ? 'en' : 'pt'; } catch {}
function element(tag, text, attrs = {}) {
  const node = document.createElement(tag);
  if (text !== null) node.textContent = text;
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}
function link(text, url, external = false) {
  return element('a', text, {href:url, ...(external ? {target:'_blank',rel:'noopener noreferrer'} : {})});
}
function render() {
  const t = UI[language], content = PAGES[page][language];
  document.documentElement.lang = language === 'pt' ? 'pt-BR' : 'en';
  document.title = `${t[page]} — MotorLink`;
  document.querySelector('meta[name="description"]').setAttribute('content',content.intro);
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t[node.dataset.text];
  for (const button of document.querySelectorAll('[data-language]')) button.setAttribute('aria-pressed', String(button.dataset.language === language));
  const main = document.querySelector('main');
  const heading = element('h1',content.title,{id:'page-title'});
  const type = {help:'guide',privacy:'policy',terms:'conditions'}[page];
  main.replaceChildren(element('p',t[type],{class:'eyebrow'}), heading, element('p',content.intro,{class:'intro'}),element('p',t.updated,{class:'meta'}));
  const toc = element('nav',null,{class:'toc','aria-label':t.contents});
  toc.append(element('strong',t.contents));
  const list = element('ol',null);
  content.sections.forEach(([title],i) => {
    const item = element('li',null);
    item.append(link(title,`#section-${i + 1}`));
    list.append(item);
  });
  toc.append(list); main.append(toc);
  content.sections.forEach(([title,paragraphs],i) => {
    const section = element('section',null,{'aria-labelledby':`title-${i + 1}`,id:`section-${i + 1}`});
    section.append(element('h2',title,{id:`title-${i + 1}`}));
    for (const paragraph of paragraphs) section.append(element('p',paragraph));
    main.append(section);
  });
  const official = document.querySelector('.official-links');
  official.replaceChildren();
  for (const [label,url] of LINKS) {
    const li = element('li',null); li.append(link(t[label] || label,url,true)); official.append(li);
  }
  document.querySelector('.copyright').textContent = `© ${new Date().getFullYear()} ${t.rights}`;
}
for (const button of document.querySelectorAll('[data-language]')) button.addEventListener('click',() => {
  language = button.dataset.language;
  try { localStorage.setItem('motorlink.lang',language); } catch {}
  render();
});
render();
