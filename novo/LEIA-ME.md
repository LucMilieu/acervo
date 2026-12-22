# Acervo vivo, versão nova (teste)

Aplicativo do Jardim Botânico Mborayhu para coletar, numerar, etiquetar, nomear e acompanhar plantas vivas. Funciona sem internet. Não altera nada do aplicativo que está no ar na raiz deste repositório.

## Testar

Precisa de um endereço `https` próprio. **Não use uma pasta dentro do endereço do aplicativo antigo**: o cache dele responderia no lugar deste. Qualquer hospedagem de arquivos estáticos serve; publique o conteúdo desta pasta (sem `servidor/` e `ferramentas/`).

Sem servidor, tudo fica só no celular e os números são provisórios. Ao ligar o servidor, recebem números definitivos e pedem etiqueta nova.

## Ligar o servidor

1. Crie uma planilha **nova** no Google e abra Extensões > Apps Script.
2. Cole `servidor/Codigo.gs` e rode `preparar` uma vez.
3. Em Configurações do projeto > Propriedades do script, copie `SENHA`. Para o Pl@ntNet, crie a propriedade `PLANTNET` com a chave de my.plantnet.org.
4. Implantar > Nova implantação > App da Web, executar como você, acesso "Qualquer pessoa".
5. No aplicativo, Ajustes > Servidor do Jardim: cole o endereço que termina em `/exec` e a senha.

A senha e a chave nunca entram no código nem neste repositório.

## Publicar uma versão

Mude `BUILD` em `sw.js` e `VERSAO` em `js/base.js`. Os celulares mostram o aviso de versão nova.

## O que vem de outras pessoas

| Peça | Origem | Licença |
|---|---|---|
| Voz (`voz/`) | Kroko ASR, Banafo, modelo português, comprimido para 4 bits | CC BY-SA, ver `voz/LICENCA.txt` |
| ONNX Runtime Web | Microsoft | MIT |
| Tesseract.js e dados `por` | Projeto Tesseract | Apache 2.0 |
| jsQR | Cosmo Wolfe | Apache 2.0 |
| qrcode-generator | Kazuhiko Arase | MIT |
| Nomes de plantas | Flora e Funga do Brasil, JBRJ | CC BY |
| Municípios e unidades de conservação | IBGE; CNUC/MMA | dados abertos |
| Identificação por foto | Pl@ntNet | termos em my.plantnet.org |
| Letra Inter | Rasmus Andersson | OFL |

Lettera e Silva são as letras da identidade do Jardim e têm licença comercial: confira se ela cobre uso em aplicativo.
