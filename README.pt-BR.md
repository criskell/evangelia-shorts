# evangelia

*[Read in English](README.md)*

Transforma um versículo bíblico em vídeo vertical: imagem de natureza, música calma, narração em português e legendas que acendem palavra por palavra. A saída é 1080x1920, 30fps, H.264.

## Começando

Precisa de Node 18 ou mais novo e do ffmpeg.

```bash
npm install
npm run tui
```

Escolha um versículo e aperte enter. O primeiro vídeo não exige chave nenhuma.

![A tela de estúdio da interface de terminal](screenshot.png)

Três telas, alternadas com `ctrl+b`: studio, library e environment. A tela environment cria e edita o `.env` por você, e tudo nele é opcional.

## CLI

```bash
npm run gen -- --theme esperanca
npm run gen -- --lookup "Rm 11.33-36"
npm run gen -- --text "..." --reference "Salmos 94:18"
```

Os vídeos caem em `out/`. Cada renderização fica registrada em `data/library.db`, com legenda e status de publicação.

## Licenciamento

Apenas traduções da Bíblia em domínio público, e música restrita a CC0 ou CC-BY. Os créditos ficam ao lado de cada vídeo em `out/`.

## Testes

```bash
npm test
npm run build
```
