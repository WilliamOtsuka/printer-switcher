# URL Printer Switcher

Extensão do Chrome que troca a impressora padrão do Windows conforme a URL da aba ativa.

- Regras: "se a URL contém X, use a impressora Y" (a primeira regra que casar vale).
- Impressora padrão: usada quando nenhuma regra casa.
- Funciona só no **Windows** e precisa de um **host nativo** (PowerShell) registrado no sistema.

```
extension/   a extensão (carregada sem compactação no Chrome)
host/        o host nativo e o script de instalação
```

## Como funciona

1. A extensão vigia a aba ativa da janela em foco.
2. Ao mudar de aba ou de URL, escolhe a impressora pela primeira regra que casar (ou a padrão).
3. Pede ao host (`run.bat` → `switch_printer.ps1`) para trocar a impressora padrão do Windows.
4. O Chrome encontra o host pelo registro do Windows, e só aceita extensões listadas em `allowed_origins`.

---

## Instalação

Pré-requisitos: Windows 10/11, Chrome, permissão de administrador (só para o passo 4).

### 1. Coloque a pasta num lugar fixo
Extraia o projeto em uma pasta definitiva, por exemplo `C:\Tools\printer-switcher`.
**Não mova a pasta depois**: o ID da extensão e o registro dependem do caminho dela.

### 2. Carregue a extensão no Chrome
1. Abra `chrome://extensions`.
2. Ative **Modo do desenvolvedor** (canto superior direito).
3. Clique em **Carregar sem compactação** e escolha a pasta `extension`.
4. Copie o **ID** da extensão (32 letras, aparece no cartão dela).

### 3. Coloque o ID no host
Abra `host\host_manifest.json` e deixe o ID exatamente assim, com a barra no final:

```json
"allowed_origins": [
  "chrome-extension://COLE_O_ID_AQUI/"
]
```
Salve como UTF-8 **sem BOM** (o Bloco de Notas atual salva assim).

### 4. Registre o host
Clique com o botão direito em `host\install_host.bat` → **Executar como administrador**.

Ele faz três coisas:
- registra o host para o Chrome e para o Edge (`HKLM\Software\...\NativeMessagingHosts`);
- aplica a política do Chrome `PrintPreviewUseSystemDefaultPrinter = 1`, para o diálogo de impressão abrir na impressora padrão do Windows (o Chrome passa a exibir "Gerenciado pela sua organização");
- não altera nada nos seus arquivos.

### 5. Reinicie o Chrome
Feche **todas** as janelas do Chrome (confira na bandeja do sistema) e abra de novo.
Em `chrome://policy`, clique em **Recarregar políticas** e confirme que aparece `PrintPreviewUseSystemDefaultPrinter` = `true`.

### 6. Configure
1. Clique no ícone da extensão. A página de opções lista as impressoras do Windows.
2. Escolha a **Default printer** (usada quando nenhuma regra casa).
3. Adicione regras: trecho da URL + impressora. Exemplos: `/produtos` → Argox, `/nfe` → Zebra.
4. Ordem importa: as regras valem de cima para baixo, então coloque os trechos mais específicos primeiro.

### 7. Teste
Abra uma página que case com uma regra. O ícone da extensão mostra o selo **OK** e, ao passar o mouse, o nome da impressora aplicada. Para conferir:
**Configurações do Windows → Bluetooth e dispositivos → Impressoras e scanners**: a impressora padrão deve ter mudado.

---

## Desinstalação

Faça nesta ordem.

### 1. Remova a extensão
`chrome://extensions` → **Remover** na extensão.

### 2. Remova o registro (CMD como administrador)

```bat
reg delete "HKLM\Software\Google\Chrome\NativeMessagingHosts\com.my_system.printer_switcher" /f
reg delete "HKLM\Software\Microsoft\Edge\NativeMessagingHosts\com.my_system.printer_switcher" /f
reg delete "HKLM\SOFTWARE\Policies\Google\Chrome" /v PrintPreviewUseSystemDefaultPrinter /f
```

Se você registrou o host antes por outro método (versões antigas deste projeto), apague também a chave do usuário. Se ela não existir, o erro de "não encontrado" é normal:

```bat
reg delete "HKCU\Software\Google\Chrome\NativeMessagingHosts\com.my_system.printer_switcher" /f
```

### 3. (Opcional) Devolva o controle da impressora ao Windows
O host liga `LegacyDefaultPrinterMode = 1` no seu usuário, para o Windows não desfazer a troca. Para voltar ao comportamento original (o Windows gerencia a impressora padrão), no CMD comum:

```bat
reg delete "HKCU\Software\Microsoft\Windows NT\CurrentVersion\Windows" /v LegacyDefaultPrinterMode /f
```

### 4. Apague a pasta do projeto
Depois de remover o registro, apague a pasta (por exemplo `C:\Tools\printer-switcher`).

### 5. Reinicie o Chrome
Feche tudo e abra de novo. Em `chrome://policy`, clique em **Recarregar políticas**; a política deve ter sumido.

---

## Reinstalação

### Reinstalar do zero
Faça a **Desinstalação** completa e depois a **Instalação** completa.

### Mudei a pasta do projeto de lugar
1. Em `chrome://extensions`, remova a extensão e carregue de novo a nova pasta `extension` (o ID provavelmente muda).
2. Atualize o ID em `host\host_manifest.json` (passo 3 da instalação).
3. Rode `host\install_host.bat` de novo como administrador (ele registra o caminho da pasta atual).
4. Reinicie o Chrome.

### Só mudou o ID da extensão
1. Atualize o ID em `host\host_manifest.json`.
2. Recarregue a extensão em `chrome://extensions` e abra de novo a página de opções.

Não precisa rodar o `install_host.bat` nem reiniciar o Chrome, porque o manifest do host é lido a cada conexão. Isso só vale se a pasta não mudou.

### Atualizar para uma versão nova do código
Substitua os arquivos, clique em **Recarregar** no cartão da extensão em `chrome://extensions` e, se a pasta `host` mudou de lugar, rode o `install_host.bat` de novo.

---

## Problemas comuns

| Mensagem ou sintoma | Causa provável | O que fazer |
|---|---|---|
| "The native host is not installed" / "Specified native messaging host not found" | Host não registrado ou caminho errado | Rode `host\install_host.bat` como administrador e reinicie o Chrome |
| "This extension ID is not allowed by the host" / "forbidden" | ID da extensão diferente do `allowed_origins` | Corrija o ID (passo 3). Se persistir, procure uma chave antiga em `HKCU` (veja a Desinstalação, passo 2): ela tem prioridade sobre a de `HKLM` |
| "Native host has exited" | O script falhou ao iniciar | Rode `host\run.bat` no CMD e veja se aparece algum erro de PowerShell |
| Selo **ERR** no ícone | O host respondeu com erro | Passe o mouse no ícone para ler o motivo (ex.: impressora não encontrada) |
| A impressora do Windows muda, mas o diálogo do Chrome abre em outra | A política não foi aplicada | Confira `chrome://policy`, rode o `install_host.bat` como administrador e reinicie o Chrome |
| O Windows volta para a impressora anterior | "Deixar o Windows gerenciar a impressora padrão" ativo | O host já ajusta isso; se persistir, desative a opção em Impressoras e scanners |
| A troca não acontece em um site | O trecho da URL não casa | Confira o endereço real da aba (PDFs podem abrir como `blob:`) e ajuste a regra |

## Limitações

- O cache da última impressora vale até fechar o Chrome: se outro programa mudar a padrão, a extensão só reaplica quando a impressora desejada mudar.
- A troca acontece ao ativar ou navegar a aba, não no clique de imprimir.
- O tamanho do papel das impressoras de etiqueta vem do driver e do layout do site.
- Não foi testado em todas as versões do Windows; se algo falhar, comece pela tabela acima.
