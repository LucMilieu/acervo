# Acervo vivo, versão nova (teste)

Aplicativo do Jardim Botânico Mborayhu para coletar, numerar, etiquetar, nomear e acompanhar plantas vivas. Funciona sem internet. Não altera nada do aplicativo que está no ar na raiz deste repositório.

## Testar

Precisa de um endereço `https` próprio. **Não use uma pasta dentro do endereço do aplicativo antigo**: o cache dele responderia no lugar deste. Qualquer hospedagem de arquivos estáticos serve; publique o conteúdo desta pasta (sem `servidor/` e `ferramentas/`).

Sem servidor, tudo fica só no celular e os números são provisórios. Ao ligar o servidor, recebem números definitivos e pedem etiqueta nova.

## Ligar o servidor

1. Crie uma planilha **nova** no Google, abra Extensões > Apps Script, cole `servidor/Codigo.gs` e salve.
2. Implantar > Nova implantação > App da Web, executar como você, acesso "Qualquer pessoa". Copie o endereço que termina em `/exec`.
3. Volte à planilha e recarregue a página. No menu **Acervo vivo**, toque em **Preparar** e cole o endereço.
4. Aparece um **código de acesso** para cada pessoa. No aplicativo: Ajustes > Servidor do Jardim, colar, Ligar.
5. Para o Pl@ntNet, no mesmo menu, **Chave do Pl@ntNet** (conta em my.plantnet.org).

O código de acesso vale como senha: um por pessoa, mandado só para ela. Perdeu o celular? Menu **Cancelar um acesso**, depois **Nova pessoa**. Senhas e chaves nunca entram neste repositório.

Ao mudar `Codigo.gs`, publique uma nova versão da mesma implantação, para o endereço não mudar.

## Como as coisas funcionam

- **Números**: cada celular reserva 30 números quando tem internet. Dois celulares não repetem número.
- **Mesma planta mexida em dois celulares**: campos diferentes se juntam sozinhos. Se for o mesmo campo, aparece em Início, "Duas versões", e alguém escolhe. As outras plantas seguem sendo enviadas.
- **QR da etiqueta**: `https://mborayhu.org/P/` seguido de um código fixo da planta. Não muda quando ela ganha nome ou número novo. O endereço só abre fora do aplicativo quando existir a página de visitantes.
- **Planta visada**: em "Ponto exato e restrição". Esconde o lugar na etiqueta de herbário e não envia fotos ao Pl@ntNet.
- **JABOT**: a planilha é um rascunho. Confira com o modelo oficial antes de importar.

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
| SheetJS 0.18.5 | SheetJS LLC | Apache 2.0, ver `lib/LICENSE-xlsx.txt` |
| Nomes de plantas | Flora e Funga do Brasil, JBRJ | CC BY |
| Municípios e unidades de conservação | IBGE; CNUC/MMA | dados abertos |
| Identificação por foto | Pl@ntNet | termos em my.plantnet.org |
| Letra Inter | Rasmus Andersson | OFL |

Lettera e Silva são as letras da identidade do Jardim e têm licença comercial: confira se ela cobre uso em aplicativo.

## Caminho de uma planta

Coletar guarda a foto e o código. Depois, **Completar** pergunta nome, origem e lugar, um por tela, e tudo pode ser pulado. O número sai sozinho no fim. Etiquetas ficam em um atalho à parte e nunca travam o resto.
