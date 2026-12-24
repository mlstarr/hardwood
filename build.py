import os
ROOT=os.path.dirname(os.path.abspath(__file__));R=ROOT+'/src/'
js='\n'.join(open(R+f+'.js').read() for f in ['00data','01core','02people','03sim','04league','05office','06draft','07ui'])
css=open(R+'style.css').read().split('</style>')[0]
html='''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>The Front Office: Hardwood</title>
<meta name="claude:search" content="A basketball general manager simulation game. The player runs an NBA franchise: salary cap, trades, scouting, draft lottery, free agency, staff and coaching decisions, over many seasons. Cream paper and serif styling with team colors. Also called a franchise mode, GM sim or front office game.">
<meta name="description" content="Run an NBA franchise: the cap, the draft board, the phones and the room.">
<style>
:root{
  --paper:#E3E2D3; --paper2:#EDECE2; --card:#F3F2E9;
'''+css+open(R+'extra.css').read()+'''</style>
</head>
<body>
<header id="hdr"></header>
<main id="view"></main>
<nav id="nav"></nav>
<div id="modal"></div>
<input type="file" id="file" accept="application/json,.json" hidden>
<script>
"use strict";
'''+js+'''
</script>
</body>
</html>
'''
open(ROOT+'/index.html','w').write(html);print(len(html))
