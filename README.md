# URL Printer Switcher

Extensão do Chrome (Windows) que troca a **impressora padrão do Windows** conforme a **URL da aba ativa**.

Exemplo: no ERP, a página de produtos imprime na Argox (etiquetas de gôndola), a página de NF-e na Zebra, e qualquer outra página na HP laser.

- **Regras:** "se a URL contém X, use a impressora Y". A primeira regra que casar vale.
- **Impressora padrão:** usada quando nenhuma regra casa.
- **Editar e excluir regras** na página de opções, com tema claro e escuro.
- Só a aba ativa da janela em foco decide a impressora, e o host só é chamado quando a impressora muda.

> Funciona **somente no Windows**. O Chrome não permite que extensões troquem a impressora do sistema, então a extensão fala com um pequeno **host nativo** (PowerShell). O instalador `.exe` cuida dele para você.

---

## Instalação (com o instalador)

Requisitos: Windows 10/11, Chrome e permissão de administrador.

### 1. Baixe o instalador
Na aba **Releases** deste repositório, baixe o `PrinterSwitcherSetup.exe` da versão mais recente.

### 2. Execute o instalador
1. Dê um duplo clique no `PrinterSwitcherSetup.exe`.
2. **Aviso do Windows ("Editor desconhecido" / SmartScreen):** o instalador não é assinado digitalmente. Clique em **Mais informações → Executar assim mesmo**.
3. Aceite o pedido de administrador (UAC).
4. Deixe marcada a opção **"Make Chrome's print dialog use the Windows default printer"**. Ela faz o diálogo de impressão do Chrome abrir na impressora padrão do Windows. Em contrapartida, o Chrome passa a exibir "Gerenciado pela sua organização".
5. Conclua a instalação. No final, deixe marcada a opção que abre `chrome://extensions`.

O instalador:
- copia o host e a extensão para `C:\Program Files\PrinterSwitcher`;
- registra o host no Windows para Chrome e Edge;
- aplica a política de impressão do Chrome (se você marcou a opção).

### 3. Carregue a extensão no Chrome
O Chrome não permite que um instalador ative extensões fora da loja, então este passo é manual (só na primeira vez):

1. Em `chrome://extensions`, ative o **Modo do desenvolvedor** (canto superior direito).
2. Clique em **Carregar sem compactação**.
3. Escolha a pasta `extension` dentro da pasta de instalação (padrão: `C:\Program Files\PrinterSwitcher\extension`).
4. Confira o ID no cartão da extensão. Deve ser:

   ```
   mfheapenpolhdigghhghpndhkjmcopnk
   ```

   O ID é fixo (o `manifest.json` tem um campo `key`), por isso o host já está liberado para ele.

> Enquanto a extensão estiver carregada assim, o Chrome pode exibir, ao abrir, um aviso sobre "extensões do modo desenvolvedor". É esperado; basta fechar o aviso.

### 4. Reinicie o Chrome
Feche **todas** as janelas (confira a bandeja do sistema) e abra de novo.
Em `chrome://policy`, clique em **Recarregar políticas** e confirme que aparece `PrintPreviewUseSystemDefaultPrinter` = `true`.

### 5. Configure
1. Clique no ícone da extensão: a página de opções lista as impressoras do Windows.
2. Escolha a **Default printer** (ou deixe em *None* para não mexer quando nenhuma regra casar).
3. Adicione regras: trecho da URL + impressora. Exemplos: `/produtos` → Argox, `/nfe` → Zebra.
4. As regras valem de cima para baixo: coloque os trechos mais específicos primeiro.

### 6. Teste
Abra uma página que case com uma regra. O ícone mostra o selo **OK** e, ao passar o mouse, a impressora aplicada. Confira em
**Configurações do Windows → Bluetooth e dispositivos → Impressoras e scanners**.

---

## Atualização

1. Baixe o `PrinterSwitcherSetup.exe` da versão nova e execute-o. Ele atualiza a instalação existente.
2. Em `chrome://extensions`, clique em **Recarregar** no cartão da extensão.

## Desinstalação

Faça nesta ordem:

1. **Remova a extensão:** `chrome://extensions` → **Remover**.
2. **Desinstale o programa:** Configurações do Windows → **Aplicativos → Aplicativos instalados** → *URL Printer Switcher Host* → **Desinstalar**.
   Isso apaga os arquivos e remove o registro do host e a política do Chrome.
3. **(Opcional) Devolva o controle da impressora ao Windows.** O host liga `LegacyDefaultPrinterMode = 1` no seu usuário, para o Windows não desfazer a troca. Para reverter, no CMD comum:
   ```bat
   reg delete "HKCU\Software\Microsoft\Windows NT\CurrentVersion\Windows" /v LegacyDefaultPrinterMode /f
   ```
4. **Reinicie o Chrome** e, em `chrome://policy`, clique em **Recarregar políticas**: a política deve ter sumido.

## Reinstalação

| Situação | O que fazer |
|---|---|
| Reinstalar do zero | Desinstale (passos acima) e execute o `PrinterSwitcherSetup.exe` de novo, depois carregue a extensão |
| Instalei em outra pasta | Remova a extensão e carregue de novo a pasta `extension` do novo local; reinicie o Chrome |
| A extensão sumiu do Chrome, mas o programa continua instalado | Carregue de novo a pasta `extension` (passo 3 da instalação) |
| O ID da extensão é diferente do ID acima | Veja *Problemas comuns* |

---

## Instalação manual (sem o `.exe`)

Para quem prefere não usar o instalador:

1. Baixe o repositório numa pasta fixa (por exemplo `C:\Tools\printer-switcher`). Não mova a pasta depois.
2. Carregue a pasta `extension` em `chrome://extensions` (passo 3 acima).
3. Clique com o botão direito em `host\install_host.bat` → **Executar como administrador**. Ele registra o host (Chrome e Edge) e aplica a política do Chrome.
4. Reinicie o Chrome (passos 4 a 6 acima).

Para desfazer: remova a extensão e execute `host\uninstall_host.bat` como administrador.
Se mover a pasta depois, rode o `install_host.bat` de novo.

---

## Gerar o instalador (para quem mantém o projeto)

1. Instale o **Inno Setup 6.3 ou mais novo** (gratuito).
2. Abra `installer\PrinterSwitcher.iss` e compile (**Build → Compile**, Ctrl+F9) ou use:
   ```bat
   "C:\Program Files (x86)\Inno Setup 6\ISCC.exe" installer\PrinterSwitcher.iss
   ```
   O resultado é `installer\output\PrinterSwitcherSetup.exe` (a pasta `output` está no `.gitignore`).
3. Teste em um ambiente limpo (Windows Sandbox ou máquina virtual): instalar, carregar a extensão, conferir `chrome://policy`, desinstalar.
4. Publique: crie uma **Release** no GitHub e anexe o `.exe`. Coloque na descrição o hash SHA-256:
   ```bat
   certutil -hashfile PrinterSwitcherSetup.exe SHA256
   ```
5. A cada versão nova, atualize `AppVersion` no `.iss` e `version` no `extension\manifest.json`.

O instalador aceita instalação silenciosa:
```bat
PrinterSwitcherSetup.exe /VERYSILENT /SUPPRESSMSGBOXES /TASKS="chromepolicy"
```

### Estrutura

```
extension/   a extensão do Chrome
host/        host nativo (PowerShell) e scripts de instalação manual
installer/   script do Inno Setup e texto exibido ao final da instalação
```

O campo `key` do `extension/manifest.json` fixa o ID da extensão (`mfheapenpolhdigghhghpndhkjmcopnk`), e o `host/host_manifest.json` já o libera em `allowed_origins`. Se você remover ou trocar a `key`, atualize esse ID no `host_manifest.json`.

---

## Problemas comuns

| Mensagem ou sintoma | Causa provável | O que fazer |
|---|---|---|
| "The native host is not installed" / "Specified native messaging host not found" | Host não registrado | Execute o instalador de novo (ou `host\install_host.bat` como administrador) e reinicie o Chrome |
| "This extension ID is not allowed by the host" / "forbidden" | ID da extensão diferente do `allowed_origins` | Confira o ID em `chrome://extensions`. Se for outro, edite `host_manifest.json` (na pasta de instalação) com `chrome-extension://SEU_ID/`. Se persistir, procure uma chave antiga em `HKCU\Software\Google\Chrome\NativeMessagingHosts`: ela tem prioridade sobre a de `HKLM` |
| "Native host has exited" | O script falhou ao iniciar | Rode `run.bat` (na pasta de instalação) no CMD e veja se aparece algum erro do PowerShell |
| Selo **ERR** no ícone | O host respondeu com erro | Passe o mouse no ícone para ler o motivo (ex.: impressora não encontrada) |
| A impressora do Windows muda, mas o diálogo do Chrome abre em outra | A política não foi aplicada | Confira `chrome://policy`, reinstale marcando a opção da política e reinicie o Chrome |
| O Windows volta para a impressora anterior | "Deixar o Windows gerenciar a impressora padrão" ativo | O host já ajusta isso; se persistir, desative a opção em Impressoras e scanners |
| A troca não acontece em um site | O trecho da URL não casa | Confira o endereço real da aba (PDFs podem abrir como `blob:`) e ajuste a regra |
| A extensão some depois de desinstalar/reinstalar | A pasta `extension` foi apagada pela desinstalação | Reinstale e carregue a pasta `extension` de novo |

## Limitações

- O cache da última impressora vale até fechar o Chrome: se outro programa mudar a padrão, a extensão só reaplica quando a impressora desejada mudar.
- A troca acontece ao ativar ou navegar a aba, não no clique de imprimir.
- O tamanho do papel das impressoras de etiqueta vem do driver e do layout do site.
- Altera a impressora padrão do Windows para **todos** os programas do usuário.
- A extensão é carregada no modo desenvolvedor, então o Chrome exibe o aviso correspondente ao iniciar.
- Não foi testado em todas as versões do Windows.

## Privacidade

A extensão lê a URL da aba ativa apenas localmente, para comparar com as suas regras. As regras ficam em `chrome.storage.local`. Nada é enviado pela rede.
