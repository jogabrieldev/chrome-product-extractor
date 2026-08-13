# Amazon Product Collector

Extensão para Google Chrome que coleta informações de produtos da **Amazon Brasil** e organiza promoções em uma fila local. Ela captura automaticamente dados como ASIN, título, preços, imagem, vendedor e disponibilidade, permitindo revisar as informações antes da exportação.

## Como utilizar

1. Abra a página de um produto em `amazon.com.br`.
2. Clique no ícone da extensão e depois em **Capturar produto**.
3. Revise o título e os preços exibidos.
4. Informe o link de afiliado gerado pelo **SiteStripe** e, se desejar, a categoria.
5. Clique em **Adicionar à fila**.
6. Repita o processo para outros produtos e clique em **Gerar JSON** para baixar a lista.

A fila fica salva localmente no Chrome. Produtos também podem ser removidos individualmente ou apagados de uma só vez com **Limpar fila**.

## Instalação manual

Em `chrome://extensions`, ative o **Modo do desenvolvedor**, selecione **Carregar sem compactação** e escolha a pasta deste projeto.

> A extensão funciona em páginas de produtos da Amazon Brasil e não envia os dados automaticamente para serviços externos.
