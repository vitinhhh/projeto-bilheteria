## Preencham (avaliado no vídeo)

**Link do vídeo:** https://drive.google.com/drive/folders/1ie30ev4m05iP1_q0Yk-gu0hHND2XODH1?usp=sharing

### Integrantes

| Nome | Usuário do GitHub | Parte principal |
| :--- | :--- | :--- |
| Victor Hugo Barbosa Vasconcelos | vitinhhh | Projeto inteiro (regras, preço, domínio, bilheteria, servidor, bench, README e vídeo) |

### Decisões

1. **Concorrência.** O `bilheteria.reservar` confere o pedido, procura o evento e chama `evento.reservar(poltronas)` sem nenhum `await` no meio. Como o Node roda o JavaScript numa linha só, nenhum outro pedido consegue entrar entre a conferência das poltronas e a marcação delas: o primeiro pedido a chegar marca, e o segundo recebe `PoltronaOcupadaErro` (409). O `await` perigoso era o do pagamento (`await comTempoLimite(pagar(total), ...)`). Se as poltronas fossem marcadas depois dele, dois pedidos para a mesma poltrona passariam pela conferência enquanto esperavam a operadora, e os dois seriam cobrados. Marcando antes, quem perde a disputa é recusado antes de qualquer cobrança.

2. **OO.** O `Evento` esconde a lista de poltronas vendidas (campo `#vendidas`). Quem está fora só lê `disponivel` e só altera pelos métodos `reservar` e `liberar`, que garantem as regras (poltrona dentro da capacidade, sem repetição, sem vender duas vezes). O `reservar` é tudo ou nada porque um pedido pode ter várias pessoas (uma família): se uma poltrona estiver ocupada, nenhuma do pedido pode ficar marcada, senão sobrariam poltronas presas sem venda. Por isso o método confere todas antes de marcar qualquer uma. Os erros são uma hierarquia (`ErroDeNegocio` e quatro filhas) porque cada erro carrega o próprio status HTTP. Assim o servidor só verifica se o erro é um `ErroDeNegocio` e responde com `erro.status`, sem um `if` por tipo de erro, e dá para criar um erro novo sem mexer no servidor.

3. **Funcional.** As funções de `preco.ts` são puras: o mesmo parâmetro sempre dá o mesmo resultado, não mudam nada fora delas e não dependem de servidor, relógio ou operadora. Isso facilita testar, entender e reutilizar. Para testar sem subir o servidor, basta chamar a função e comparar o resultado, por exemplo `calcularTotal([{..., valor: 50}, {..., valor: 100}])` deve dar `165`, e `valorDoIngresso(80)("meia")` deve dar `40`. A regra de meia entra por parâmetro em `montarIngressos`, então o teste pode passar qualquer regra.

4. **Se fosse em outro paradigma.** Se o `Evento` fosse funcional, em vez de uma classe com estado escondido, teríamos um objeto imutável e uma função `reservar(evento, poltronas)` que devolveria um evento novo com as poltronas marcadas. A vantagem é que a função fica pura e fácil de testar, e não há estado escondido. A desvantagem é que a bilheteria precisaria guardar o evento atual e trocar a referência a cada venda, e na concorrência isso exigiria cuidado para que dois pedidos não partissem do mesmo evento antigo e um sobrescrevesse a venda do outro. Para este problema, em que o estado muda o tempo todo e precisa ser protegido, a classe com `#` ficou melhor.

5. **Concorrente × paralelo.** Os pedidos são concorrentes (vários em andamento ao mesmo tempo, intercalados nos `await`), mas não paralelos: o JavaScript executa um trecho de cada vez. É por isso que conferir e marcar as poltronas, sem `await` no meio, é seguro. Se a venda rodasse em vários núcleos ao mesmo tempo, duas execuções poderiam conferir ao mesmo tempo que a poltrona está livre e as duas marcá-la (condição de corrida). Seria preciso uma trava (mutex) ou uma operação atômica em volta da conferência e da marcação, com os custos disso: espera por causa da trava, risco de deadlock e código mais difícil. O contador do `reservaId` também precisaria ser atômico.

### Resultados do bench

| Cenário | Pedidos | Tempo (ms) | Vendidos | Poltrona ocupada | Falha de pagamento |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Padrão (`main.ts`) | 200 | 310 | 95 | 100 | 5 |

O bench ocupa as poltronas do evento 1: para rodar de novo, parem o `npm start` (Ctrl+C) e subam outra
vez.

O que os números mostram:

- Nenhuma poltrona foi vendida duas vezes: foram 95 vendas e o evento 1 terminou com 5 poltronas disponíveis (100 − 95 = 5).
- Os 100 erros 409 são o segundo pedido de cada poltrona, recusados antes da cobrança, então ninguém foi cobrado sem ter poltrona.
- Os 5 erros 502 vieram da operadora falsa (10% de falha). Nesses casos as poltronas foram devolvidas com `liberar`, e é por isso que sobraram 5 livres.
- Os 200 pedidos levaram 310 ms (cerca de 644 pedidos por segundo), embora cada cobrança demore 80 ms. Os pedidos não esperam uns pelos outros: enquanto um aguarda o `await`, o Node atende os demais. Em sequência levaria uns 16 segundos.