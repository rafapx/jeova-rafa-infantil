# Jeová Rafá Infantil

Aplicativo infantil independente do aplicativo adulto. Campanha de 17 a 31 de dezembro de 2026.

## Uso

Abra a capa, toque em **Vamos começar!**, informe o primeiro nome e escolha o personagem menino ou menina. Não precisa criar conta nem informar e-mail ou senha. O perfil fica salvo no navegador.

Cada dia tem o pedido de oração original, referências bíblicas que podem ser marcadas individualmente, os pedidos pessoais e o registro **Deus falou comigo**. Ao concluir leitura e oração, a criança ganha uma pedrinha e avança na escadinha. Quinze dias completos formam a coleção do troféu. O encontro no topo é ilustrado com crianças em oração; não é uma classificação nem acompanhamento de outros participantes em tempo real.

## Dados

Nome, personagem, marcações e anotações privadas ficam neste aparelho. Fechar e abrir o aplicativo conserva os dados, mas limpar os dados do navegador ou trocar de aparelho exige restaurar uma cópia do diário. A opção de cópia está na Ajuda. O aplicativo sempre abre pela capa.

Só uma reflexão escolhida para compartilhar é enviada ao mural infantil. Comentários também são públicos. A autoria aparece no mural; as exportações do mural usam identificadores sem nomes. As tabelas `kids_reflections` e `kids_comments` são exclusivas desta versão. A autenticação anônima acontece automaticamente ao publicar. Não use chaves secretas no frontend.

## Conteúdo e validação

Texto de origem: Jeova_Rafa_Infantil.pdf, fornecido pela organização. As 15 orações, títulos, referências e orientação foram preservados, com alterações apenas de disposição e espaços. Foram conferidos 46 blocos com extração independente do PDF. O PDF original não faz parte do repositório.

Execute `npm run check` para validar sintaxe e os 15 testes de comportamento. `npm start` abre o servidor local na porta 4176. O mural foi verificado com publicações técnicas temporárias, removidas ao final.

## Publicação

Site estático compatível com GitHub Pages, sem dependências de produção. O cache offline desta versão é separado do adulto. O SQL em `supabase-setup.sql` documenta a estrutura já aplicada; não execute novamente sem revisar o estado do banco.

As ilustrações complementares foram geradas para este projeto. A capa foi fornecida pela organização.
