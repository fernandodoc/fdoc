# fernandodoc — A volta completa

Site da fernandodoc (sites, marketing digital, audiovisual e treinamentos).

**Conceito:** o site é uma rotação de 0° a 360°. Cada serviço é um quadrante, e uma bússola no canto marca em graus o quanto da "volta" o visitante já fez.

- `000° → 090°` Sites
- `090° → 180°` Marketing
- `180° → 270°` Audiovisual
- `270° → 360°` Treinamentos

## Destaques
- Sol de 360 linhas (uma por grau) em canvas, que reage ao cursor e mostra o ângulo
- Pranchas generativas por serviço: malha responsiva que se reorganiza, 1.440 pontos que viram sinal, diafragma de câmera controlado pelo mouse, cavalo de xadrez saltando num tabuleiro isométrico
- A equação "vender + p/ + clientes × repetir = é isso" percorrida na horizontal com o scroll
- Planos como luas em órbita; ao clicar, a lua escolhida entra no briefing
- Briefing que monta a mensagem e abre no WhatsApp
- HTML/CSS/JS puro, sem dependências; respeita `prefers-reduced-motion`

## Rodar localmente
```
python -m http.server 5360
```
Abra http://localhost:5360

