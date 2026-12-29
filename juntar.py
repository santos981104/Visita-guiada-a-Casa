"""
Junta a página, o estilo, o logótipo e todos os .js num só ficheiro: Visita_guiada_a_Casa.html
Correr depois de mudar o código:  python juntar.py
"""
import base64
import re
from pathlib import Path

pasta = Path(__file__).parent


def ler(nome):
    return (pasta / nome).read_text(encoding='utf-8')


pagina = ler('index.html')
pagina = pagina.replace('<link rel="stylesheet" href="estilo.css">', '<style>\n' + ler('estilo.css') + '</style>')
pagina = re.sub(r'<script src="(.+?)"></script>', lambda m: f'<script>\n// ===== {m[1]} =====\n{ler(m[1])}</script>', pagina)

logo = base64.b64encode((pasta / 'imagens/logo-ua.png').read_bytes()).decode()
pagina = pagina.replace('imagens/logo-ua.png', 'data:image/png;base64,' + logo)

(pasta / 'Visita_guiada_a_Casa.html').write_text(pagina, encoding='utf-8')
print('Visita_guiada_a_Casa.html criado')
