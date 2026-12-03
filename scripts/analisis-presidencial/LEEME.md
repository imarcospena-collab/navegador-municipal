# Análisis de las reglas presidenciales (dic. 2026)

Repite las noches presidenciales de 2020 y 2024 colegio por colegio y calibra las reglas de `mapa/reglas.js`.
Los XLSX de la JCE no se suben (pesan mucho). Las rutas de los scripts apuntan a la sesión donde se hicieron (`/home/claude/...`): ajústalas.

Orden: `prep.py` (XLSX → bloques por colegio) → `replay2.py` (órdenes de llegada; aceptación contra los boletines reales) →
`ev2.py` y `cv.py` (error de la corrección, rangos) → `tend.py`, `tend2.py` (tendencia) → `runoff2.py` (segunda vuelta) →
`drift2.py` (banda de tamaño y control de deriva) → `export.py` (noches para `mapa/pruebas/repeticiones.json`).

Bloques 2020 deducidos de los datos (cuadran exactos con el total oficial; había dos repartos posibles de aliados menores con el mismo total nacional, se usó uno):
PRM = PRM, DXC, F.AMPLIO, MODA, PAL, PCR, PDP, PP, UDC · PLD = PLD, APD, PHD, PPC, PRD, PRI, PRSD · FP = FP, BIS, FNP, PQDC, PRSC, PUN.
2024: FP = FP, BIS, PDI, PQDC, PSC · PLD solo · candidatos propios PED, GENS, OD, PRD, PPT, F.AMPLIO · PRM = el resto.
