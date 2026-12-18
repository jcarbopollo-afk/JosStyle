#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# Verificación automática de JosStyle.
#
# Comprueba dos cosas distintas:
#   1. Que el proyecto COMPILA (vite build) y que la función serverless es
#      sintácticamente válida.
#   2. Que no se ha roto ninguna de las REGLAS INVARIANTES del proyecto
#      (docs/01_ESPECIFICACION_MAESTRA.md §11), que hasta ahora solo se
#      comprobaban a mano fase a fase.
#
# Uso:  bash scripts/verificar.sh
# Sale con código 1 si algo falla, para poder encadenarlo en un hook o CI.
# ---------------------------------------------------------------------------
set -uo pipefail
cd "$(dirname "$0")/.."

FALLOS=0
ok ()   { printf '  \033[32m✓\033[0m %s\n' "$1"; }
fallo() { printf '  \033[31m✗\033[0m %s\n' "$1"; FALLOS=$((FALLOS+1)); }
aviso() { printf '  \033[33m!\033[0m %s\n' "$1"; }

echo ""
echo "═══ 1. COMPILACIÓN ═══"

if [ ! -d node_modules ]; then
  aviso "node_modules no existe — ejecuta 'npm install' primero"
  exit 1
fi

if npm run build >/tmp/jc_build.log 2>&1; then
  ok "vite build sin errores ($(grep -o '✓ [0-9]* modules transformed' /tmp/jc_build.log | head -1))"
else
  fallo "vite build FALLA — ver /tmp/jc_build.log"
  tail -25 /tmp/jc_build.log
fi

if node --input-type=module -e "$(cat api/ask-ai.js)" 2>/tmp/jc_api.log; then
  ok "api/ask-ai.js sintácticamente válido"
else
  fallo "api/ask-ai.js tiene un error de sintaxis"; cat /tmp/jc_api.log
fi

echo ""
echo "═══ 2. PRUEBAS ═══"

if node --import ./scripts/resolver-vite.mjs scripts/test-puntuacion.mjs >/tmp/jc_test.log 2>&1; then
  ok "puntuacion.js — $(grep -c '✓' /tmp/jc_test.log) comprobaciones"
else
  fallo "Fallan pruebas de puntuacion.js"; grep '✗' /tmp/jc_test.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-personalizacion.mjs >/tmp/jc_pers.log 2>&1; then
  ok "Personalización (ME F2) — $(grep -c '✓' /tmp/jc_pers.log) comprobaciones"
else
  fallo "Fallan pruebas de personalización"; grep '✗' /tmp/jc_pers.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-papelera.mjs >/tmp/jc_pap.log 2>&1; then
  ok "Papelera (ME F3) — $(grep -c '✓' /tmp/jc_pap.log) comprobaciones"
else
  fallo "Fallan pruebas de la papelera"; grep '✗' /tmp/jc_pap.log
fi

if node scripts/smoke.mjs test-modulos.jsx >/tmp/jc_mod.log 2>&1; then
  ok "Módulos activables (ME F1) — $(grep -c '✓' /tmp/jc_mod.log) comprobaciones"
else
  fallo "Fallan pruebas del sistema de módulos"; grep '✗' /tmp/jc_mod.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-buscador.mjs >/tmp/jc_busc.log 2>&1; then
  ok "Buscador, motor e intención (BI F2-F4) — $(grep -c '✓' /tmp/jc_busc.log) comprobaciones"
else
  fallo "Fallan pruebas del buscador de funciones"; grep '✗' /tmp/jc_busc.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-armario.mjs >/tmp/jc_arm.log 2>&1; then
  ok "Armario, outfits e historial (AR F1-F3) — $(grep -c '✓' /tmp/jc_arm.log) comprobaciones"
else
  fallo "Fallan pruebas del armario"; grep '✗' /tmp/jc_arm.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-armario-inteligencia.mjs >/tmp/jc_arm4.log 2>&1; then
  ok "Estadísticas y recomendaciones (AR F4) — $(grep -c '✓' /tmp/jc_arm4.log) comprobaciones"
else
  fallo "Fallan pruebas de la inteligencia del armario"; grep '✗' /tmp/jc_arm4.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-fondos.mjs >/tmp/jc_fondos.log 2>&1; then
  ok "Fondos, fotografía y editor (FO F1-F3) — $(grep -c '✓' /tmp/jc_fondos.log) comprobaciones"
else
  fallo "Fallan pruebas del sistema de fondos"; grep '✗' /tmp/jc_fondos.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-tema-colores.mjs >/tmp/jc_tema.log 2>&1; then
  ok "Colores y personalización manual (FO F4+F7) — $(grep -c '✓' /tmp/jc_tema.log) comprobaciones"
else
  fallo "Fallan pruebas del sistema de colores"; grep '✗' /tmp/jc_tema.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-detector-colores.mjs >/tmp/jc_det.log 2>&1; then
  ok "Detector de colores (FO F5) — $(grep -c '✓' /tmp/jc_det.log) comprobaciones"
else
  fallo "Fallan pruebas del detector de colores"; grep '✗' /tmp/jc_det.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-recomendador-apariencia.mjs >/tmp/jc_reco.log 2>&1; then
  ok "Sistema Recomendado (FO F6) — $(grep -c '✓' /tmp/jc_reco.log) comprobaciones"
else
  fallo "Fallan pruebas del recomendador de apariencia"; grep '✗' /tmp/jc_reco.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-presets-apariencia.mjs >/tmp/jc_pre.log 2>&1; then
  ok "Presets de apariencia (FO F8) — $(grep -c '✓' /tmp/jc_pre.log) comprobaciones"
else
  fallo "Fallan pruebas de los presets"; grep '✗' /tmp/jc_pre.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-legibilidad.mjs >/tmp/jc_leg.log 2>&1; then
  ok "Legibilidad y contraste (FO F9) — $(grep -c '✓' /tmp/jc_leg.log) comprobaciones"
else
  fallo "Fallan pruebas de legibilidad"; grep '✗' /tmp/jc_leg.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-imagenes.mjs >/tmp/jc_img.log 2>&1; then
  ok "Optimización de imágenes (FO F11) — $(grep -c '✓' /tmp/jc_img.log) comprobaciones"
else
  fallo "Fallan pruebas de optimización de imágenes"; grep '✗' /tmp/jc_img.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-rachas.mjs >/tmp/jc_rachas.log 2>&1; then
  ok "Motor de rachas (RA F1) — $(grep -c '✓' /tmp/jc_rachas.log) comprobaciones"
else
  fallo "Falla el motor de rachas"; grep '✗' /tmp/jc_rachas.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-rachas-servicio.mjs >/tmp/jc_rachas2.log 2>&1; then
  ok "Persistencia y servicio de rachas (RA F2) — $(grep -c '✓' /tmp/jc_rachas2.log) comprobaciones"
else
  fallo "Falla la capa persistente de rachas"; grep '✗' /tmp/jc_rachas2.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-rachas-gamificacion.mjs >/tmp/jc_rachas3.log 2>&1; then
  ok "Gamificación de rachas (RA F3) — $(grep -c '✓' /tmp/jc_rachas3.log) comprobaciones"
else
  fallo "Falla la gamificación de rachas"; grep '✗' /tmp/jc_rachas3.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-horario.mjs >/tmp/jc_horario.log 2>&1; then
  ok "Arquitectura de Horario Top (HT F1) — $(grep -c '✓' /tmp/jc_horario.log) comprobaciones"
else
  fallo "Falla la arquitectura de Horario Top"; grep '✗' /tmp/jc_horario.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-horario-datos.mjs >/tmp/jc_horario2.log 2>&1; then
  ok "Modelo de datos de Horario Top (HT F2) — $(grep -c '✓' /tmp/jc_horario2.log) comprobaciones"
else
  fallo "Falla el modelo de datos de Horario Top"; grep '✗' /tmp/jc_horario2.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-audio.mjs >/tmp/jc_audio.log 2>&1; then
  ok "Sistema global de sonido (SO F1) — $(grep -c '✓' /tmp/jc_audio.log) comprobaciones"
else
  fallo "Falla el sistema global de sonido"; grep '✗' /tmp/jc_audio.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-audio-eventos.mjs >/tmp/jc_audio3.log 2>&1; then
  ok "Catálogo de eventos y jerarquía (SO F3) — $(grep -c '✓' /tmp/jc_audio3.log) comprobaciones"
else
  fallo "Falla el catálogo de eventos de sonido"; grep '✗' /tmp/jc_audio3.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-especificacion-sonidos.mjs >/tmp/jc_audio4.log 2>&1; then
  ok "Biblioteca sonora definida (SO F4) — $(grep -c '✓' /tmp/jc_audio4.log) comprobaciones"
else
  fallo "Falla la especificación de sonidos"; grep '✗' /tmp/jc_audio4.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-estilo-hombre.mjs >/tmp/jc_eh1.log 2>&1; then
  ok "Arquitectura de Estilo de Hombre (EH F1) — $(grep -c '✓' /tmp/jc_eh1.log) comprobaciones"
else
  fallo "Falla la arquitectura de Estilo de Hombre"; grep '✗' /tmp/jc_eh1.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-gestion-modulos.mjs >/tmp/jc_eh2.log 2>&1; then
  ok "Gestión y personalización de módulos (EH F2) — $(grep -c '✓' /tmp/jc_eh2.log) comprobaciones"
else
  fallo "Falla la gestión de módulos de Estilo de Hombre"; grep '✗' /tmp/jc_eh2.log
fi

# Fase A de Imagen personal (2026-10-31) — ningún texto que se lea promete una fase ya llegada.
if node --import ./scripts/resolver-vite.mjs scripts/test-imagen-textos.mjs >/tmp/jc_eh_textos.log 2>&1; then
  ok "Imagen personal: textos sin fases ya llegadas y plaquitas que funcionan (Fase A) — $(grep -c '✓' /tmp/jc_eh_textos.log) comprobaciones"
else
  fallo "Imagen personal: un texto promete una fase o una plaquita se quedó «por llegar»"; grep '✗' /tmp/jc_eh_textos.log
fi

# Fase B de Imagen personal (2026-11-01) — la portada: seis tarjetas iguales, Hábitos y rutinas, accesos rápidos y nada perdido.
if node scripts/smoke.mjs test-portada-eh.jsx >/tmp/jc_eh_portada.log 2>&1; then
  ok "Imagen personal: la portada de seis tarjetas (Fase B) — $(grep -c '✓' /tmp/jc_eh_portada.log) comprobaciones"
else
  fallo "Imagen personal: la portada de seis tarjetas no está como se decidió"; grep '✗' /tmp/jc_eh_portada.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-configuracion-inicial.mjs >/tmp/jc_eh3.log 2>&1; then
  ok "Primera configuración y perfil (EH F3) — $(grep -c '✓' /tmp/jc_eh3.log) comprobaciones"
else
  fallo "Falla la primera configuración de Estilo de Hombre"; grep '✗' /tmp/jc_eh3.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-datos-estilo-hombre.mjs >/tmp/jc_eh4.log 2>&1; then
  ok "Capa de datos compartidos (EH F4) — $(grep -c '✓' /tmp/jc_eh4.log) comprobaciones"
else
  fallo "Falla la capa de datos de Estilo de Hombre"; grep '✗' /tmp/jc_eh4.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-armario-estilo-hombre.mjs >/tmp/jc_eh5.log 2>&1; then
  ok "Armario integrado en Estilo de Hombre (EH F5) — $(grep -c '✓' /tmp/jc_eh5.log) comprobaciones"
else
  fallo "Falla la integración del armario en Estilo de Hombre"; grep '✗' /tmp/jc_eh5.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-perfil-estilo.mjs >/tmp/jc_eh6.log 2>&1; then
  ok "Perfil de estilo y preferencias (EH F6) — $(grep -c '✓' /tmp/jc_eh6.log) comprobaciones"
else
  fallo "Falla el perfil de estilo"; grep '✗' /tmp/jc_eh6.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-perfil-capilar.mjs >/tmp/jc_eh7.log 2>&1; then
  ok "Perfil capilar y motor de cuestionarios (EH F7) — $(grep -c '✓' /tmp/jc_eh7.log) comprobaciones"
else
  fallo "Falla el perfil capilar"; grep '✗' /tmp/jc_eh7.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-rutinas-pelo.mjs >/tmp/jc_eh8.log 2>&1; then
  ok "Rutinas y seguimiento de pelo (EH F8) — $(grep -c '✓' /tmp/jc_eh8.log) comprobaciones"
else
  fallo "Fallan las rutinas de pelo"; grep '✗' /tmp/jc_eh8.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-recomendaciones-pelo.mjs >/tmp/jc_eh9.log 2>&1; then
  ok "Recomendaciones capilares sin IA (EH F9) — $(grep -c '✓' /tmp/jc_eh9.log) comprobaciones"
else
  fallo "Fallan las recomendaciones de pelo"; grep '✗' /tmp/jc_eh9.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-productos-pelo.mjs >/tmp/jc_eh10.log 2>&1; then
  ok "Productos capilares y packs (EH F10) — $(grep -c '✓' /tmp/jc_eh10.log) comprobaciones"
else
  fallo "Fallan los productos capilares"; grep '✗' /tmp/jc_eh10.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-peluqueria.mjs >/tmp/jc_eh11.log 2>&1; then
  ok "Peluquería: calendario y cortes (EH F11) — $(grep -c '✓' /tmp/jc_eh11.log) comprobaciones"
else
  fallo "Falla la peluquería"; grep '✗' /tmp/jc_eh11.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-cortes-pelo.mjs >/tmp/jc_eh12.log 2>&1; then
  ok "Cortes, preferencias y recomendaciones (EH F12) — $(grep -c '✓' /tmp/jc_eh12.log) comprobaciones"
else
  fallo "Fallan los cortes de pelo"; grep '✗' /tmp/jc_eh12.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-perfil-piel.mjs >/tmp/jc_eh13.log 2>&1; then
  ok "Skincare: perfil de piel (EH F13) — $(grep -c '✓' /tmp/jc_eh13.log) comprobaciones"
else
  fallo "Falla el perfil de piel"; grep '✗' /tmp/jc_eh13.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-rutinas-piel.mjs >/tmp/jc_eh14.log 2>&1; then
  ok "Rutinas de skincare y motor común (EH F14) — $(grep -c '✓' /tmp/jc_eh14.log) comprobaciones"
else
  fallo "Fallan las rutinas de piel"; grep '✗' /tmp/jc_eh14.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-seguimiento-piel.mjs >/tmp/jc_eh15.log 2>&1; then
  ok "Seguimiento y evolución de la piel (EH F15) — $(grep -c '✓' /tmp/jc_eh15.log) comprobaciones"
else
  fallo "Falla el seguimiento de la piel"; grep '✗' /tmp/jc_eh15.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-recomendaciones-piel.mjs >/tmp/jc_eh16.log 2>&1; then
  ok "Recomendaciones de skincare sin IA (EH F16) — $(grep -c '✓' /tmp/jc_eh16.log) comprobaciones"
else
  fallo "Fallan las recomendaciones de piel"; grep '✗' /tmp/jc_eh16.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-productos-piel.mjs >/tmp/jc_eh17.log 2>&1; then
  ok "Productos, farmacia, Amazon y packs de skincare (EH F17) — $(grep -c '✓' /tmp/jc_eh17.log) comprobaciones"
else
  fallo "Fallan los productos de piel"; grep '✗' /tmp/jc_eh17.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-perfil-barba.mjs >/tmp/jc_eh20.log 2>&1; then
  ok "Barba y afeitado: perfil y configuración (EH F20) — $(grep -c '✓' /tmp/jc_eh20.log) comprobaciones"
else
  fallo "Falla el perfil de barba"; grep '✗' /tmp/jc_eh20.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-rutinas-barba.mjs >/tmp/jc_eh21.log 2>&1; then
  ok "Rutinas y seguimiento de barba (EH F21) — $(grep -c '✓' /tmp/jc_eh21.log) comprobaciones"
else
  fallo "Fallan las rutinas de barba"; grep '✗' /tmp/jc_eh21.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-sonrisa.mjs >/tmp/jc_eh23.log 2>&1; then
  ok "Higiene bucal y sonrisa (EH F23) — $(grep -c '✓' /tmp/jc_eh23.log) comprobaciones"
else
  fallo "Falla el módulo de sonrisa"; grep '✗' /tmp/jc_eh23.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-perfumes.mjs >/tmp/jc_eh24.log 2>&1; then
  ok "Perfumes y fragancias (EH F24) — $(grep -c '✓' /tmp/jc_eh24.log) comprobaciones"
else
  fallo "Falla el módulo de perfumes"; grep '✗' /tmp/jc_eh24.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-recomendaciones-perfumes.mjs >/tmp/jc_eh25.log 2>&1; then
  ok "Recomendaciones, rotación y colección de perfumes (EH F25) — $(grep -c '✓' /tmp/jc_eh25.log) comprobaciones"
else
  fallo "Fallan las recomendaciones de perfumes"; grep '✗' /tmp/jc_eh25.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-accesorios.mjs >/tmp/jc_eh26.log 2>&1; then
  ok "Accesorios y estilo personal (EH F26) — $(grep -c '✓' /tmp/jc_eh26.log) comprobaciones"
else
  fallo "Fallan los accesorios"; grep '✗' /tmp/jc_eh26.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-gustos.mjs >/tmp/jc_eh27.log 2>&1; then
  ok "Gustos, intereses y cosas que quiero hacer (EH F27) — $(grep -c '✓' /tmp/jc_eh27.log) comprobaciones"
else
  fallo "Fallan los gustos"; grep '✗' /tmp/jc_eh27.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-objetivos-eh.mjs >/tmp/jc_eh28.log 2>&1; then
  ok "Objetivos y experiencias personales (EH F28) — $(grep -c '✓' /tmp/jc_eh28.log) comprobaciones"
else
  fallo "Falla el puente con Objetivos"; grep '✗' /tmp/jc_eh28.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-mi-estilo.mjs >/tmp/jc_eh29.log 2>&1; then
  ok "Perfil de estilo personal (EH F29) — $(grep -c '✓' /tmp/jc_eh29.log) comprobaciones"
else
  fallo "Falla Mi estilo"; grep '✗' /tmp/jc_eh29.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-pantalla-eh.mjs >/tmp/jc_eh30.log 2>&1; then
  ok "Pantalla, organización y personalización (EH F30-F31) — $(grep -c '✓' /tmp/jc_eh30.log) comprobaciones"
else
  fallo "Falla la pantalla principal"; grep '✗' /tmp/jc_eh30.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-ideas-estilo.mjs >/tmp/jc_eh32.log 2>&1; then
  ok "Recomendaciones generales de estilo (EH F32) — $(grep -c '✓' /tmp/jc_eh32.log) comprobaciones"
else
  fallo "Fallan las ideas de estilo"; grep '✗' /tmp/jc_eh32.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-descubrir.mjs >/tmp/jc_eh33.log 2>&1; then
  ok "Descubrir e inspiración (EH F33) — $(grep -c '✓' /tmp/jc_eh33.log) comprobaciones"
else
  fallo "Falla Descubrir"; grep '✗' /tmp/jc_eh33.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-preferencias-estilo.mjs >/tmp/jc_eh34.log 2>&1; then
  ok "Perfil y preferencias avanzadas (EH F34) — $(grep -c '✓' /tmp/jc_eh34.log) comprobaciones"
else
  fallo "Fallan las preferencias de estilo"; grep '✗' /tmp/jc_eh34.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-progreso-estilo.mjs >/tmp/jc_eh35.log 2>&1; then
  ok "Estadísticas y progreso de estilo (EH F35) — $(grep -c '✓' /tmp/jc_eh35.log) comprobaciones"
else
  fallo "Falla el progreso de estilo"; grep '✗' /tmp/jc_eh35.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-gestion-estilo.mjs >/tmp/jc_eh36.log 2>&1; then
  ok "Gestión global de módulos (EH F36) — $(grep -c '✓' /tmp/jc_eh36.log) comprobaciones"
else
  fallo "Falla la gestión de módulos"; grep '✗' /tmp/jc_eh36.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-buscador-estilo.mjs >/tmp/jc_eh37.log 2>&1; then
  ok "Buscador y navegación interna (EH F37) — $(grep -c '✓' /tmp/jc_eh37.log) comprobaciones"
else
  fallo "Falla el buscador de estilo"; grep '✗' /tmp/jc_eh37.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-avisos-estilo.mjs >/tmp/jc_eh38.log 2>&1; then
  ok "Notificaciones y recordatorios (EH F38) — $(grep -c '✓' /tmp/jc_eh38.log) comprobaciones"
else
  fallo "Fallan los avisos de estilo"; grep '✗' /tmp/jc_eh38.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-integracion-estilo.mjs >/tmp/jc_eh39.log 2>&1; then
  ok "Integración con el resto de JosStyle (EH F39) — $(grep -c '✓' /tmp/jc_eh39.log) comprobaciones"
else
  fallo "Falla la integración de Estilo de hombre"; grep '✗' /tmp/jc_eh39.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-primer-uso.mjs >/tmp/jc_eh40.log 2>&1; then
  ok "Primer uso y configuración inicial (EH F40) — $(grep -c '✓' /tmp/jc_eh40.log) comprobaciones"
else
  fallo "Falla el primer uso de Estilo de hombre"; grep '✗' /tmp/jc_eh40.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-estados-estilo.mjs >/tmp/jc_eh41.log 2>&1; then
  ok "Estados vacíos, carga y errores (EH F41) — $(grep -c '✓' /tmp/jc_eh41.log) comprobaciones"
else
  fallo "Fallan los estados de Estilo de hombre"; grep '✗' /tmp/jc_eh41.log
fi

# ⚠️ EH F42 — además de sus propias comprobaciones, esta suite pasa el revisor de
# accesibilidad por TODAS las vistas de JosStyle, no solo por Estilo de hombre.
if node --import ./scripts/resolver-vite.mjs scripts/test-accesibilidad-eh.mjs >/tmp/jc_eh42.log 2>&1; then
  ok "Accesibilidad y usabilidad (EH F42) — $(grep -c '✓' /tmp/jc_eh42.log) comprobaciones"
else
  fallo "Alguna pantalla incumple las reglas de accesibilidad"; grep '✗' /tmp/jc_eh42.log
fi

# ⚠️ EH F43 — comprueba el aislamiento por usuario (RLS de `app_data`), que no haya
# secretos en el cliente y que Estilo de hombre no duplique ningún sistema global.
if node --import ./scripts/resolver-vite.mjs scripts/test-privacidad-estilo.mjs >/tmp/jc_eh43.log 2>&1; then
  ok "Seguridad, privacidad y control de datos (EH F43) — $(grep -c '✓' /tmp/jc_eh43.log) comprobaciones"
else
  fallo "Falla la privacidad de Estilo de hombre"; grep '✗' /tmp/jc_eh43.log
fi

# ⚠️ EH F18 — Higiene y Cuidado corporal son DOS módulos (C-25, contestada por Josué),
# así que lo que más se comprueba aquí es que apagar uno no toca el otro.
if node --import ./scripts/resolver-vite.mjs scripts/test-cuerpo-higiene.mjs >/tmp/jc_eh18.log 2>&1; then
  ok "Cuerpo e higiene: configuración y perfil (EH F18) — $(grep -c '✓' /tmp/jc_eh18.log) comprobaciones"
else
  fallo "Falla Cuerpo e higiene"; grep '✗' /tmp/jc_eh18.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-rutinas-cuerpo.mjs >/tmp/jc_eh19.log 2>&1; then
  ok "Cuerpo e higiene: rutinas y recomendaciones (EH F19) — $(grep -c '✓' /tmp/jc_eh19.log) comprobaciones"
else
  fallo "Fallan las rutinas de cuerpo e higiene"; grep '✗' /tmp/jc_eh19.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-manos-pies.mjs >/tmp/jc_eh22.log 2>&1; then
  ok "Manos, uñas y pies (EH F22) — $(grep -c '✓' /tmp/jc_eh22.log) comprobaciones"
else
  fallo "Falla manos, uñas y pies"; grep '✗' /tmp/jc_eh22.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-rendimiento.mjs >/tmp/jc_eh44.log 2>&1; then
  ok "Rendimiento y optimización (EH F44) — $(grep -c '✓' /tmp/jc_eh44.log) comprobaciones"
else
  fallo "Falla el rendimiento"; grep '✗' /tmp/jc_eh44.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-estructura-datos.mjs >/tmp/jc_eh45.log 2>&1; then
  ok "Estructura interna de datos (EH F45) — $(grep -c '✓' /tmp/jc_eh45.log) comprobaciones"
else
  fallo "Falla la estructura de datos"; grep '✗' /tmp/jc_eh45.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-migracion.mjs >/tmp/jc_eh46.log 2>&1; then
  ok "Migración y compatibilidad (EH F46) — $(grep -c '✓' /tmp/jc_eh46.log) comprobaciones"
else
  fallo "Falla la migración"; grep '✗' /tmp/jc_eh46.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-integrales.mjs >/tmp/jc_eh47.log 2>&1; then
  ok "Pruebas integrales (EH F47) — $(grep -c '✓' /tmp/jc_eh47.log) comprobaciones"
else
  fallo "Fallan las pruebas integrales"; grep '✗' /tmp/jc_eh47.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-auditoria-final.mjs >/tmp/jc_eh48.log 2>&1; then
  ok "Auditoría final de funciones y duplicados (EH F48) — $(grep -c '✓' /tmp/jc_eh48.log) comprobaciones"
else
  fallo "Falla la auditoría final"; grep '✗' /tmp/jc_eh48.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-coherencia-visual.mjs >/tmp/jc_eh49.log 2>&1; then
  ok "Coherencia visual con JosStyle (EH F49) — $(grep -c '✓' /tmp/jc_eh49.log) comprobaciones"
else
  fallo "Falla la coherencia visual"; grep '✗' /tmp/jc_eh49.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-microinteracciones.mjs >/tmp/jc_eh50.log 2>&1; then
  ok "Microinteracciones y animaciones (EH F50) — $(grep -c '✓' /tmp/jc_eh50.log) comprobaciones"
else
  fallo "Fallan las microinteracciones"; grep '✗' /tmp/jc_eh50.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-experiencia-real.mjs >/tmp/jc_eh51.log 2>&1; then
  ok "Control de calidad de la experiencia real (EH F51) — $(grep -c '✓' /tmp/jc_eh51.log) comprobaciones"
else
  fallo "Fallan las pruebas de experiencia real"; grep '✗' /tmp/jc_eh51.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-produccion.mjs >/tmp/jc_eh52.log 2>&1; then
  ok "Preparación para producción (EH F52) — $(grep -c '✓' /tmp/jc_eh52.log) comprobaciones"
else
  fallo "Fallan las comprobaciones de producción"; grep '✗' /tmp/jc_eh52.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-documentacion-eh.mjs >/tmp/jc_eh53.log 2>&1; then
  ok "Documentación técnica y mantenimiento (EH F53) — $(grep -c '✓' /tmp/jc_eh53.log) comprobaciones"
else
  fallo "La documentación técnica no está al día"; grep '✗' /tmp/jc_eh53.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-recuperacion.mjs >/tmp/jc_eh54.log 2>&1; then
  ok "Backup, restauración y recuperación avanzada (EH F54) — $(grep -c '✓' /tmp/jc_eh54.log) comprobaciones"
else
  fallo "Falla la recuperación avanzada"; grep '✗' /tmp/jc_eh54.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-escalabilidad.mjs >/tmp/jc_eh55.log 2>&1; then
  ok "Escalabilidad y futuras funciones (EH F55) — $(grep -c '✓' /tmp/jc_eh55.log) comprobaciones"
else
  fallo "Falla la escalabilidad"; grep '✗' /tmp/jc_eh55.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-ia-estilo.mjs >/tmp/jc_eh56.log 2>&1; then
  ok "Integración profunda con la IA (EH F56) — $(grep -c '✓' /tmp/jc_eh56.log) comprobaciones"
else
  fallo "Falla la integración con la IA"; grep '✗' /tmp/jc_eh56.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-aprendizaje.mjs >/tmp/jc_eh57.log 2>&1; then
  ok "Aprendizaje y personalización progresiva (EH F57) — $(grep -c '✓' /tmp/jc_eh57.log) comprobaciones"
else
  fallo "Falla el aprendizaje"; grep '✗' /tmp/jc_eh57.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-insights.mjs >/tmp/jc_eh58.log 2>&1; then
  ok "Insights y resúmenes inteligentes (EH F58) — $(grep -c '✓' /tmp/jc_eh58.log) comprobaciones"
else
  fallo "Fallan los insights"; grep '✗' /tmp/jc_eh58.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-resumen-periodico.mjs >/tmp/jc_eh59.log 2>&1; then
  ok "Resumen semanal y mensual (EH F59) — $(grep -c '✓' /tmp/jc_eh59.log) comprobaciones"
else
  fallo "Falla el resumen periódico"; grep '✗' /tmp/jc_eh59.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-contextual.mjs >/tmp/jc_eh60.log 2>&1; then
  ok "Recomendaciones contextuales (EH F60) — $(grep -c '✓' /tmp/jc_eh60.log) comprobaciones"
else
  fallo "Fallan las recomendaciones contextuales"; grep '✗' /tmp/jc_eh60.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-acciones-rapidas.mjs >/tmp/jc_eh61.log 2>&1; then
  ok "Acciones rápidas e inteligentes (EH F61) — $(grep -c '✓' /tmp/jc_eh61.log) comprobaciones"
else
  fallo "Fallan las acciones rápidas"; grep '✗' /tmp/jc_eh61.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-usabilidad.mjs >/tmp/jc_eh62.log 2>&1; then
  ok "Accesibilidad y usabilidad avanzada (EH F62) — $(grep -c '✓' /tmp/jc_eh62.log) comprobaciones"
else
  fallo "Falla la usabilidad avanzada"; grep '✗' /tmp/jc_eh62.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-seguridad-eh.mjs >/tmp/jc_eh63.log 2>&1; then
  ok "Seguridad, privacidad y control de datos (EH F63) — $(grep -c '✓' /tmp/jc_eh63.log) comprobaciones"
else
  fallo "Falla la revisión de seguridad"; grep '✗' /tmp/jc_eh63.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-prueba-final.mjs >/tmp/jc_eh64.log 2>&1; then
  ok "Prueba integral end-to-end (EH F64) — $(grep -c '✓' /tmp/jc_eh64.log) comprobaciones"
else
  fallo "Falla la prueba integral"; grep '✗' /tmp/jc_eh64.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-cierre.mjs >/tmp/jc_eh65.log 2>&1; then
  ok "Cierre, congelación y entrega final (EH F65) — $(grep -c '✓' /tmp/jc_eh65.log) comprobaciones"
else
  fallo "Falla el cierre"; grep '✗' /tmp/jc_eh65.log
fi

# 🚨 Los archivos de audio de verdad, contra su ficha. Abre cada MP3 de
# public/sonidos/ y mide su duración leyendo las cabeceras de trama — sin ffmpeg,
# que la suite no puede depender de nada externo. Hasta que existió, la ficha se
# probaba contra números escritos a mano y un sonido de 400 ms habría pasado.
if node --import ./scripts/resolver-vite.mjs scripts/test-archivos-sonido.mjs >/tmp/jc_audiofiles.log 2>&1; then
  ok "Los archivos de audio cumplen su ficha — $(grep -c '✓' /tmp/jc_audiofiles.log) comprobaciones"
else
  fallo "Algún archivo de audio se sale de su ficha"; grep '✗' /tmp/jc_audiofiles.log
fi

# 🚨 El hallazgo de la F63, cerrado el 2026-09-04 por decisión de Josué. Importa
# el handler de verdad y le pasa un req falso: sin sesión tiene que dar 401 y NO
# llegar a Anthropic. Va sin resolver-vite: api/ está fuera de src/.
if node scripts/test-endpoint-ia.mjs >/tmp/jc_endpoint.log 2>&1; then
  ok "El endpoint de la IA pide sesión (F63) — $(grep -c '✓' /tmp/jc_endpoint.log) comprobaciones"
else
  fallo "El endpoint de la IA deja pasar a quien no debe"; grep '✗' /tmp/jc_endpoint.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-sonido-produccion.mjs >/tmp/jc_so5.log 2>&1; then
  ok "Producción, integración y test final (SO F5) — $(grep -c '✓' /tmp/jc_so5.log) comprobaciones"
else
  fallo "Falla la producción de sonido"; grep '✗' /tmp/jc_so5.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-calendario.mjs >/tmp/jc_cal.log 2>&1; then
  ok "Calendario Universal · recurrencias — $(grep -c '✓' /tmp/jc_cal.log) comprobaciones"
else
  fallo "Fallan las recurrencias del calendario"; grep '✗' /tmp/jc_cal.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-horario-editor.mjs >/tmp/jc_horario3.log 2>&1; then
  ok "Editor visual de horarios (HT F3) — $(grep -c '✓' /tmp/jc_horario3.log) comprobaciones"
else
  fallo "Falla el editor visual de horarios"; grep '✗' /tmp/jc_horario3.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-horario-estructura.mjs >/tmp/jc_horario4.log 2>&1; then
  ok "Configuración avanzada del horario (HT F4) — $(grep -c '✓' /tmp/jc_horario4.log) comprobaciones"
else
  fallo "Falla la configuración avanzada del horario"; grep '✗' /tmp/jc_horario4.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-actividades.mjs >/tmp/jc_horario5.log 2>&1; then
  ok "Actividades como entidades (HT F5) — $(grep -c '✓' /tmp/jc_horario5.log) comprobaciones"
else
  fallo "Falla el sistema de actividades"; grep '✗' /tmp/jc_horario5.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-hoy.mjs >/tmp/jc_horario6.log 2>&1; then
  ok "Motor de contexto temporal y HOY (HT F6) — $(grep -c '✓' /tmp/jc_horario6.log) comprobaciones"
else
  fallo "Falla el motor de contexto temporal"; grep '✗' /tmp/jc_horario6.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-mochila.mjs >/tmp/jc_horario7.log 2>&1; then
  ok "Mochila inteligente (HT F7) — $(grep -c '✓' /tmp/jc_horario7.log) comprobaciones"
else
  fallo "Falla la mochila inteligente"; grep '✗' /tmp/jc_horario7.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-automatizaciones.mjs >/tmp/jc_horario8.log 2>&1; then
  ok "Motor temporal y automatizaciones (HT F8) — $(grep -c '✓' /tmp/jc_horario8.log) comprobaciones"
else
  fallo "Falla el motor temporal"; grep '✗' /tmp/jc_horario8.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-planificador.mjs >/tmp/jc_horario9.log 2>&1; then
  ok "Planificador e IA del horario (HT F9) — $(grep -c '✓' /tmp/jc_horario9.log) comprobaciones"
else
  fallo "Falla el planificador"; grep '✗' /tmp/jc_horario9.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-avisos-horario.mjs >/tmp/jc_horario10.log 2>&1; then
  ok "Motor de avisos del horario (HT F10) — $(grep -c '✓' /tmp/jc_horario10.log) comprobaciones"
else
  fallo "Falla el motor de avisos"; grep '✗' /tmp/jc_horario10.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-analitica-horario.mjs >/tmp/jc_horario11.log 2>&1; then
  ok "Analítica personal del horario (HT F11) — $(grep -c '✓' /tmp/jc_horario11.log) comprobaciones"
else
  fallo "Falla la analítica del horario"; grep '✗' /tmp/jc_horario11.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-horario-top.mjs >/tmp/jc_horario12.log 2>&1; then
  ok "Cierre y auditoría de Horario Top (HT F12) — $(grep -c '✓' /tmp/jc_horario12.log) comprobaciones"
else
  fallo "Falla el cierre de Horario Top"; grep '✗' /tmp/jc_horario12.log
fi

# 🔎 Horarios · Fase 4, entrega A — fechasSemana.js, normalizador conservador, guardia de
# versión, diagnóstico de solo lectura y su panel (`docs/19` §12.2, §12.3 y §14.1).
if node --import ./scripts/resolver-vite.mjs scripts/test-horarios-entrega-a.mjs >/tmp/jc_horario_ea.log 2>&1; then
  ok "Horarios, entrega A: conservar lo desconocido, guardia y diagnóstico — $(grep -c '✓' /tmp/jc_horario_ea.log) comprobaciones"
else
  fallo "Falla la entrega A de Horarios"; grep '✗' /tmp/jc_horario_ea.log
fi

# 🔎 Y lo que se VE en solo lectura, pintado de verdad: ni un control de escritura.
if node scripts/smoke.mjs test-horarios-solo-lectura.jsx >/tmp/jc_horario_ea_vista.log 2>&1; then
  ok "Horarios, entrega A: la solo lectura en pantalla — $(grep -c '✓' /tmp/jc_horario_ea_vista.log) comprobaciones"
else
  fallo "Falla la solo lectura de Horarios en pantalla"; grep '✗' /tmp/jc_horario_ea_vista.log
fi

# 🛡 Horarios · A-bis — la guardia del horario: testigo, filas por aparato, clasificación (E1 solo con un testigo
# válido presente), escritor condicional, bloqueo y el evaluador de la B (especificación A-bis consolidada).
if node --import ./scripts/resolver-vite.mjs scripts/test-guardia-horario.mjs >/tmp/jc_horario_abis.log 2>&1; then
  ok "Horarios, A-bis: la guardia del horario (casos 1–30, concurrencia, evaluador) — $(grep -c '✓' /tmp/jc_horario_abis.log) comprobaciones"
else
  fallo "Falla la guardia del horario (A-bis)"; grep '✗' /tmp/jc_horario_abis.log
fi
if node scripts/smoke.mjs test-guardia-horario-vista.jsx >/tmp/jc_horario_abis_vista.log 2>&1; then
  ok "Horarios, A-bis: los avisos y la pantalla de consulta, pintados — $(grep -c '✓' /tmp/jc_horario_abis_vista.log) comprobaciones"
else
  fallo "Falla la guardia del horario en pantalla (A-bis)"; grep '✗' /tmp/jc_horario_abis_vista.log
fi
# 🛡 Horarios · E1 — el escritor protegido de `horarioTop` (TP-15 A y C): sello, escritura condicional, conflicto con
# la copia apartada (D2, D2-bis), Deshacer, sin conexión, la entrega corta (D1) y la pantalla del conflicto.
if node --import ./scripts/resolver-vite.mjs scripts/test-escritor-horario.mjs >/tmp/jc_horario_e1.log 2>&1; then
  ok "Horarios, E1: el escritor protegido de horarioTop (sello, condicional, conflicto, entrega corta) — $(grep -c '✓' /tmp/jc_horario_e1.log) comprobaciones"
else
  fallo "Falla el escritor protegido de horarioTop (E1)"; grep '✗' /tmp/jc_horario_e1.log
fi
if node scripts/smoke.mjs test-escritor-horario-vista.jsx >/tmp/jc_horario_e1_vista.log 2>&1; then
  ok "Horarios, E1: el aviso del conflicto y la entrega corta, pintados — $(grep -c '✓' /tmp/jc_horario_e1_vista.log) comprobaciones"
else
  fallo "Falla el conflicto de Horarios en pantalla (E1)"; grep '✗' /tmp/jc_horario_e1_vista.log
fi
# 🛡 Horarios · E1-R · R2 — el motor del cliente de la operación protegida: el modelo (espejo de la validación y de los
# cambios por elemento del servidor), las condiciones con lo guardado, el protocolo y el turno en la cola; y el escritor de
# operaciones contra un servidor simulado (una a la vez, mismo opId, respuestas perdidas, conflicto con copia, automático).
if node --import ./scripts/resolver-vite.mjs scripts/test-operaciones-protegidas.mjs >/tmp/jc_horario_r2_op.log 2>&1; then
  ok "Horarios, E1-R · R2: la operación protegida en el cliente (validar, cambios, condiciones, protocolo, cola) — $(grep -c '✓' /tmp/jc_horario_r2_op.log) comprobaciones"
else
  fallo "Falla la operación protegida en el cliente (R2)"; grep '✗' /tmp/jc_horario_r2_op.log
fi
if node --import ./scripts/resolver-vite.mjs scripts/test-escritor-operaciones.mjs >/tmp/jc_horario_r2_esc.log 2>&1; then
  ok "Horarios, E1-R · R2: el escritor de operaciones (idempotencia, respuestas perdidas, conflicto, protocolo) — $(grep -c '✓' /tmp/jc_horario_r2_esc.log) comprobaciones"
else
  fallo "Falla el escritor de operaciones (R2)"; grep '✗' /tmp/jc_horario_r2_esc.log
fi
# 🛡 Horarios E1-R · R3 — la integración: borrar una asignatura en UNA operación, Deshacer como inversa, H-12, H-13 y
# C1–C6, con el escritor de R2 contra el doble de las funciones del servidor (el mismo del recorrido de Chromium).
if node --import ./scripts/resolver-vite.mjs scripts/test-asignatura-protegida.mjs >/tmp/jc_horario_r3.log 2>&1; then
  ok "Horarios, E1-R · R3: borrar una asignatura (todo o nada), Deshacer, H-12, H-13 y C1–C6 — $(grep -c '✓' /tmp/jc_horario_r3.log) comprobaciones"
else
  fallo "Falla la integración de la operación protegida (R3)"; grep '✗' /tmp/jc_horario_r3.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-cambios-apartados.mjs >/tmp/jc_horario_r4.log 2>&1; then
  ok "Horarios, E1-R · R4: Cambios apartados (inspeccionar, recuperar sin pisar, nada se elimina solo) — $(grep -c '✓' /tmp/jc_horario_r4.log) comprobaciones"
else
  fallo "Falla Cambios apartados (R4)"; grep '✗' /tmp/jc_horario_r4.log
fi

# 🧯 F-1 · F-2 · F-3 (auditoría de E1-P) — Deshacer no deja Imagen personal de fábrica, devuelve lo borrado de Fitness
# sin pisar lo guardado después (por cambios, con condiciones), la papelera no suelta lo que no vuelve, y las
# apariencias se borran de verdad (por la papelera, también desde Gestión de temas).
if node --import ./scripts/resolver-vite.mjs scripts/test-deshacer-por-cambios.mjs >/tmp/jc_deshacer_f123.log 2>&1; then
  ok "Deshacer por cambios (F-1, F-2, F-3): Imagen personal, Fitness y apariencias — $(grep -c '✓' /tmp/jc_deshacer_f123.log) comprobaciones"
else
  fallo "Falla Deshacer por cambios (F-1, F-2, F-3)"; grep '✗' /tmp/jc_deshacer_f123.log
fi

# 🛟 Horarios · E1-R · R5 — la red de rescate (H-22, H-25) y las escrituras de versiones antiguas (H-23) en el cliente:
# describir, recuperar eligiendo elemento a elemento sin pisar lo posterior, el aviso, y el SQL preparado por su forma.
if node --import ./scripts/resolver-vite.mjs scripts/test-rescate-versiones.mjs >/tmp/jc_horario_r5.log 2>&1; then
  ok "Horarios, E1-R · R5: rescate y versiones antiguas (recuperar eligiendo, nada se pisa, nada se elimina solo) — $(grep -c '✓' /tmp/jc_horario_r5.log) comprobaciones"
else
  fallo "Falla el rescate y las versiones antiguas (R5)"; grep '✗' /tmp/jc_horario_r5.log
fi
if node scripts/smoke.mjs test-rescate-vista.jsx >/tmp/jc_horario_r5_vista.log 2>&1; then
  ok "Horarios, E1-R · R5: las copias de rescate y de versión antigua en pantalla — $(grep -c '✓' /tmp/jc_horario_r5_vista.log) comprobaciones"
else
  fallo "Fallan las copias de rescate y de versión antigua en pantalla (R5)"; grep '✗' /tmp/jc_horario_r5_vista.log
fi

if node scripts/smoke.mjs test-inicio.jsx >/tmp/jc_inicio.log 2>&1; then
  ok "Desplegable de Inicio (BI F1) — $(grep -c '✓' /tmp/jc_inicio.log) comprobaciones"
else
  fallo "Falla el desplegable de situación de Inicio"; grep '✗' /tmp/jc_inicio.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/auditar-modulos.mjs >/tmp/jc_aud.log 2>&1; then
  ok "Auditoría de integración (ME F4) — $(grep -c '✓' /tmp/jc_aud.log) comprobaciones"
else
  fallo "La auditoría de integración encuentra huecos"; grep '✗' /tmp/jc_aud.log
fi

if node scripts/smoke.mjs >/tmp/jc_smoke.log 2>&1; then
  ok "Renderizado de vistas — $(grep -c '✓' /tmp/jc_smoke.log) casos (vacío / con datos / parciales)"
else
  fallo "Alguna vista falla al renderizar"; grep '✗' /tmp/jc_smoke.log
fi

echo ""
echo "═══ 3. REGLAS INVARIANTES ═══"

# --- Regla 2: COLORS es un singleton mutable; desestructurarlo rompe el tema ---
if grep -rEn 'const[[:space:]]*\{[^}]*\}[[:space:]]*=[[:space:]]*COLORS' src/ >/tmp/jc_r2.log 2>&1; then
  fallo "Alguien desestructura COLORS (rompe el sistema de temas):"; cat /tmp/jc_r2.log
else
  ok "Nadie desestructura COLORS"
fi

# --- Regla 10 (SO F1): el audio SOLO se toca en audioEngine.js ---
# El apartado 3 de la especificación de Sonido lo dice literalmente: "Queda
# prohibido crear lógica como `new Audio(...)` repartida por la aplicación...
# Todo debe pasar por un servicio central". Sin esta regla, el primer botón que
# quiera sonar se traerá su propio `new Audio()` y el motor dejará de ser central:
# el volumen por categoría, el cooldown y las colisiones no se le aplicarían.
# Se miran LÍNEAS DE CÓDIGO, no comentarios: `audio.js` explica en su cabecera
# que el motor es el único que puede tocar un AudioContext, y esa frase no es
# una violación de la regla. Un `new Audio()` de verdad sí lo sería.
# ⚠️ Y desde EH F48 tampoco cuenta una REGLA: `auditoriaFinal.js` lleva ese
# patrón escrito para BUSCARLO, y buscarlo no es hacerlo. Son las líneas que
# declaran `prohibido:`.
# 🐛 ⚠️ **Y desde FIT F7 se quitan los comentarios DE VERDAD, no por el principio
# de la línea.** Esto excluía las líneas que EMPIEZAN por `//`, `*` o `/*`, así
# que una línea intermedia de un bloque `/* … */` sin asterisco al margen —el
# estilo que usa medio proyecto— hacía saltar la regla **con el código bien**:
# la cabecera de `entrenamiento.js` promete que ninguna pantalla hace
# `new Audio(...)`, y era justamente esa promesa la que la ponía roja. Es el
# mismo fallo que el barrido de hex en NAV F3 y el de los portales en FIT F5, por
# vigesimonovena vez. Ahora lo hace Node, que sí sabe dónde empieza y acaba un
# comentario — y también quita las CADENAS, porque `sonidoProduccion.js` NOMBRA
# el patrón dentro de un texto para prometer que no está, y nombrarlo no es
# hacerlo (la misma distinción de EH F48).
# 🚨 ⚠️ **Y de paso se descubrió que la exclusión vieja valía para CUALQUIER
# sitio de la línea, no para su principio**: `:[[:space:]]*(//|\*|/\*)` encajaba
# con un `: **negrita` o con un `http://` en mitad de un texto, así que una
# línea con un `new Audio()` DE VERDAD y una URL al lado se habría colado.
# ⚠️ Comprobado que la nueva **sigue cazando un `new Audio()` de verdad**.
MALAUDIO=$(node -e '
  import("node:fs").then(({ readdirSync, readFileSync, statSync }) => {
    const walk = (d) => readdirSync(d).flatMap((f) => {
      const p = d + "/" + f;
      return statSync(p).isDirectory() ? walk(p) : [p];
    });
    /* Quita comentarios y cadenas: nombrar el patron no es hacerlo. */
    const soloCodigo = (t) => t
      .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
      .replace(/(^|[^:])\/\/.*$/gm, "$1 ")
      .replace(/\x27(?:[^\x27\\\n]|\\.)*\x27/g, "\x27\x27")
      .replace(/"(?:[^"\\\n]|\\.)*"/g, "\"\"")
      .replace(/`(?:[^`\\]|\\.)*`/g, "``");
    const malos = [];
    for (const f of walk("src").filter((x) => /\.jsx?$/.test(x))) {
      if (f.includes("audioEngine.js")) continue;
      soloCodigo(readFileSync(f, "utf8")).split("\n").forEach((l, i) => {
        if (!/new Audio\(|AudioContext|webkitAudioContext/.test(l)) return;
        if (/prohibido:/.test(l)) return;
        malos.push(" " + f + ":" + (i + 1) + ":" + l.trim());
      });
    }
    process.stdout.write(malos.join("\n"));
  });
')
if [ -n "$MALAUDIO" ]; then
  fallo "Alguien toca el audio fuera de audioEngine.js:"; echo "$MALAUDIO"
else
  ok "El audio solo se toca en audioEngine.js"
fi

# --- Regla 3: ningún color hexadecimal suelto fuera de tokens.js ---
# Exclusiones, todas documentadas y justificadas (ver docs/01 §11 y CHANGELOG v1.11.0):
#   · tokens.js      — es la definición del sistema de tokens
#   · colorEngine.js — es el motor de color; sus candidatos de texto SON el sistema
#   · #EDEFF2        — icono de borrar foto sobre un scrim oscuro fijo, intencionado
#   · armario.js      — el color de una PRENDA no es un color de interfaz: una camiseta
#                       negra es negra en tema claro y en tema oscuro, así que no puede
#                       salir del sistema de temas. Es un dato de la prenda, como su talla,
#                       y solo se usa para pintar su muestra cuando no hay fotografía.
#                       La exclusión es del archivo entero a propósito: si mañana hace falta
#                       un color nuevo, tiene que poder añadirse ahí y en ningún otro sitio.
#   · horarioEditor.js — MISMO CASO que armario.js: el color de una ASIGNATURA es un
#                       dato suyo, como su profesor o su aula, no un color de interfaz.
#                       Matemáticas es azul en tema claro y en tema oscuro; si saliera del
#                       sistema de temas cambiaría al cambiar el tema y dejaría de
#                       identificar la asignatura. Se usa tintado al 16 % detrás del texto
#                       del tema, así que la legibilidad la sigue dando `COLORS`.
#   · líneas de comentario — mencionar un hex al explicar una decisión no es usarlo
#   · `ejemploMalo:` — EH F49: un revisor guarda EJEMPLOS de lo que busca. Un
#                     ejemplo de una violación no es una violación (igual que
#                     `prohibido:` en la regla del audio).
HEX=$(grep -rEn "#[0-9A-Fa-f]{6}" src/ --include=*.jsx --include=*.js \
      | grep -v '^src/tokens.js:' \
      | grep -v '^src/lib/colorEngine.js:' \
      | grep -v '^src/lib/armario.js:' \
      | grep -v '^src/lib/horarioEditor.js:' \
      | grep -v '#EDEFF2' \
      | grep -v 'ejemploMalo:' \
      | grep -vE ':[0-9]+:[[:space:]]*(//|\*|/\*)' \
      || true)
if [ -n "$HEX" ]; then
  fallo "Colores hexadecimales sueltos fuera de tokens.js:"; echo "$HEX"
else
  ok "Ningún hex suelto fuera de tokens.js"
fi

# ─── INVARIANTE 12 · 🐛 NUNCA `toISOString()` PARA UNA FECHA LOCAL ────────────
# Sexta vez que este proyecto pisa la misma trampa, y la última que puede pasar
# desapercibida. `new Date('2026-06-01T00:00:00')` es medianoche LOCAL, y
# `toISOString()` la pasa a UTC restando el huso: en España el resultado
# retrocede un día. Ha roto, por orden: los recordatorios de rutinas
# (motorRutinas), los eventos derivados (calendarioIntegracion), los avisos de
# Estilo de hombre, cuatro pruebas, y —lo más caro— **las tres recurrencias del
# calendario**: un evento diario que no avanzaba nunca, uno semanal que avanzaba
# seis días y uno mensual del 31 que se atascaba en el día 3.
#
# La regla: para una fecha local se usa `fechaLocalISO` (helpers.js). Se
# excluyen los comentarios, que hablan justamente de esto.
UTC=$(grep -rn "toISOString()" src/ --include=*.jsx --include=*.js \
      | grep -E "slice\(0, ?10\)|split\('T'\)" \
      | grep -vE ':[0-9]+:[[:space:]]*(//|\*|/\*)' \
      | grep -v 'Antes esto era' \
      || true)
if [ -n "$UTC" ]; then
  fallo "🐛 toISOString() usado para una fecha local (usa fechaLocalISO):"; echo "$UTC"
else
  ok "Ninguna fecha local sale de toISOString() (la trampa que rompió el calendario)"
fi

# --- Regla 4: todo overlay 'fixed inset-0' debe montarse con createPortal ---
# Si un archivo tiene un overlay a pantalla completa pero no importa createPortal,
# reintroduce el bug del containing block (ver docs/01 §5.7).
# 🐛 ⚠️ Y LA LECCIÓN DE SIEMPRE, POR VIGESIMOSEXTA VEZ: una regla que comprueba
# que el código NO hace algo tiene que quitar los COMENTARIOS antes de barrer, o
# salta con la frase que promete justamente eso. Aquí lo hizo la cabecera de
# `BibliotecaPlanesView.jsx` (FIT F5), que explica que sus menús se despliegan
# dentro de la tarjeta "sin `fixed inset-0` ni portal" — y esa vista no tiene un
# solo overlay. ⚠️ Y `PlantillasView.jsx` decía lo mismo sin saltar **solo porque
# el salto de línea le partía la frase**: la regla llevaba desde que existe
# dependiendo de dónde cayera el ajuste de línea de un comentario.
SINPORTAL=$(node -e '
  const { readdirSync, readFileSync, statSync } = require("fs");
  const { join } = require("path");
  const jsx = [];
  (function recorrer(d) {
    for (const e of readdirSync(d)) {
      const p = join(d, e);
      if (statSync(p).isDirectory()) recorrer(p);
      else if (p.endsWith(".jsx")) jsx.push(p);
    }
  })("src");
  const sinComentarios = (t) => t
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/(^|[^:])\/\/.*$/gm, "$1 ");
  const malos = jsx.filter((f) => {
    const t = readFileSync(f, "utf8");
    return /fixed inset-0/.test(sinComentarios(t)) && !/createPortal/.test(t);
  });
  process.stdout.write(malos.map((f) => " " + f).join(""));
')
if [ -n "$SINPORTAL" ]; then
  fallo "Overlays 'fixed inset-0' sin createPortal (bug de containing block):$SINPORTAL"
else
  ok "Todos los overlays a pantalla completa usan createPortal"
fi

# --- Regla 45: nada de notas internas de desarrollo en texto visible ---
# Busca solo en strings de JSX visibles, no en comentarios de código.
NOTAS=$(grep -rEn ">[^<]*(Fase [0-9]|apartados [0-9]+-[0-9]+|queda pendiente|todavía no está construid)" \
        src/views/ src/components/ --include=*.jsx 2>/dev/null | grep -v '^\s*//' || true)
if [ -n "$NOTAS" ]; then
  fallo "Notas internas de desarrollo visibles para el usuario:"; echo "$NOTAS"
else
  ok "Sin notas internas de desarrollo en la interfaz"
fi

# --- Regla 17: 'relacion' nunca en la exportación ---
if grep -n "relacion" src/lib/exportData.js >/dev/null 2>&1; then
  fallo "exportData.js menciona 'relacion' — el módulo privado NUNCA se exporta"
else
  ok "'relacion' excluida de la exportación"
fi

# --- Regla 16: el PinGate de Relación no puede quitarse ---
if grep -q "tab === 'relacion'" src/App.jsx; then
  ok "Relación sigue forzando PIN incondicionalmente"
else
  fallo "Se ha perdido la condición que fuerza el PIN en Relación"
fi

# --- Regla 39: exactamente 5 pestañas en la barra inferior ---
# 🚨 DIST F1 — el reparto cambió, la regla NO. Antes eran Inicio + 4 áreas; ahora
# son Inicio + 3 áreas + Ajustes, porque Josué eliminó «Además» como categoría y
# puso Ajustes directamente en la barra. Lo que la regla 10 protege es que sean
# CINCO, no que haya cuatro áreas: se cuenta lo que de verdad importa.
AREAS=$(grep -c "id: 'area-" src/App.jsx || echo 0)
PESTANAS=$((AREAS + 2))   # + Inicio + Ajustes
if [ "$PESTANAS" -eq 5 ]; then
  ok "Inicio + $AREAS áreas + Ajustes = 5 pestañas en la barra inferior"
else
  fallo "La barra inferior tendría $PESTANAS pestañas ($AREAS áreas + Inicio + Ajustes); deben ser 5"
fi

# --- Coherencia: todo ajuste de Apariencia que se guarda como atributo data-* del <html>
#     tiene que tener reglas CSS que lo usen. Sin esta comprobación se puede dar (y se dio,
#     con la densidad) el caso de un ajuste que se guarda, se anuncia como funcional en un
#     comentario del código y no hace absolutamente nada.
SIN_CSS=""
for attr in radio densidad motion velocidad; do
  grep -q "dataset\.$attr" src/App.jsx || { SIN_CSS="$SIN_CSS $attr(no-se-aplica)"; continue; }
  grep -q "data-$attr" src/index.css   || SIN_CSS="$SIN_CSS $attr(sin-CSS)"
done
if [ -n "$SIN_CSS" ]; then
  fallo "Ajustes de apariencia sin efecto real:$SIN_CSS"
else
  ok "Todos los ajustes de apariencia tienen efecto CSS real"
fi

# --- Coherencia: todo case de renderTab tiene entrada de navegación y viceversa ---
node --import ./scripts/resolver-vite.mjs scripts/comprobar-navegacion.mjs || FALLOS=$((FALLOS+1))

# --- ⚠️ LA APLICACIÓN DE VERDAD, EN UN NAVEGADOR ---
# Existe porque la app estuvo meses SIN ARRANCAR y ninguna de las otras 5 800
# comprobaciones lo vio: `App.jsx` no se renderizaba en ninguna prueba.
if node scripts/test-app-real.mjs >/tmp/jc_app.log 2>&1; then
  if grep -q "OMITIDA" /tmp/jc_app.log; then
    aviso "Prueba de navegador omitida (falta Playwright, no hace falta para desplegar)"
  else
    ok "La aplicación arranca, carga lo guardado y persiste — $(grep -c '✓' /tmp/jc_app.log) comprobaciones en Chromium"
  fi
else
  fallo "LA APLICACIÓN NO ARRANCA O NO GUARDA"; grep '✗' /tmp/jc_app.log
fi

# ⚠️ Dos reglas: una función de `src/lib/` sin importar (EH F15) y un componente
# JSX sin importar (EH F39) — las dos revientan en el móvil y no las ve el build.
if node scripts/test-imports.mjs >/tmp/jc_imports.log 2>&1; then
  ok "Nadie usa una función de src/lib/ ni un componente JSX sin importarlo"
else
  fallo "Hay algo usado sin importar (ReferenceError en el móvil)"; grep '✗' /tmp/jc_imports.log
fi

# ⚠️ Entrega 3 · F1, apartado 2 — un botón de eliminar que no elimina. Economía →
# Movimientos llamaba a una prop que App.jsx nunca le pasaba: la pantalla se
# pintaba perfecta y al tocar la papelera no pasaba nada.
if node scripts/test-borrados.mjs >/tmp/jc_borr.log 2>&1; then
  ok "Botones de eliminar — $(grep -o '[0-9]* en [0-9]* archivos' /tmp/jc_borr.log | head -1 | cut -d' ' -f1) revisados, todos cableados"
else
  fallo "Hay un botón de eliminar que no hace nada"; grep '✗' /tmp/jc_borr.log
fi

# ⚠️ Entrega 3 · F1, apartados 1 y 4-6 — la Safe Area del iPhone y los títulos
# duplicados de los desplegables. Las dos son de presentación y solo se ven en
# el móvil, que es donde no llega ninguna otra prueba.
# SF F1 — el barrido de Safari: lo que Chromium perdona y Safari no. Nace de la
# SC F1, donde un fallo llevaba meses invisible porque todas las pruebas corren
# en Chromium y la aplicación solo se usa en un iPhone.
# AC F2 — Apariencia tras retirar Accesibilidad: el alto contraste con su interruptor, y
# restablecer/importar que no se llevan el fondo sin decirlo.
if node --import ./scripts/resolver-vite.mjs scripts/test-apariencia.mjs >/tmp/jc_apariencia.log 2>&1; then
  ok "La auditoría de Apariencia (AC F2) — $(grep -c '✓' /tmp/jc_apariencia.log) comprobaciones"
else
  fallo "Falla la auditoría de Apariencia"; grep '✗' /tmp/jc_apariencia.log
fi
# Motion System F0 — el inventario del movimiento contra index.css, ANIMACIONES_HC y las
# vistas: una animación nueva sin mapear, un @keyframes huérfano o una duración escrita a
# mano más ponen esto rojo (la regla «todo lo nuevo hereda motion», hecha prueba).
if node --import ./scripts/resolver-vite.mjs scripts/test-motion-f0.mjs >/tmp/jc_motion_f0.log 2>&1; then
  ok "El Motion System, F0: mapa, auditoría y plan — $(grep -c '✓' /tmp/jc_motion_f0.log) comprobaciones"
else
  fallo "Falla la auditoría del Motion System (F0)"; grep '✗' /tmp/jc_motion_f0.log
fi
# Motion System F1 — el motor: la tabla de `motion.js` contra los tokens de index.css (cada modo y
# cada velocidad), la intensidad, los presets, la presencia, la interrupción, el FLIP y el cableado.
if node --import ./scripts/resolver-vite.mjs scripts/test-motion-f1.mjs >/tmp/jc_motion_f1.log 2>&1; then
  ok "El Motion System, F1: motor, tokens y primitivas — $(grep -c '✓' /tmp/jc_motion_f1.log) comprobaciones"
else
  fallo "Falla el motor del Motion System (F1)"; grep '✗' /tmp/jc_motion_f1.log
fi
# Motion System F2 — la navegación: qué clase de movimiento es cada cambio de la pila (entrar,
# volver, cambiar de sección), el scroll por pantalla, lo que no se repite al volver, el indicador
# de la barra, la transición de contenido y el límite de error de cada pantalla.
if node --import ./scripts/resolver-vite.mjs scripts/test-motion-f2.mjs >/tmp/jc_motion_f2.log 2>&1; then
  ok "El Motion System, F2: navegación y continuidad espacial — $(grep -c '✓' /tmp/jc_motion_f2.log) comprobaciones"
else
  fallo "Falla la navegación del Motion System (F2)"; grep '✗' /tmp/jc_motion_f2.log
fi
# Motion System F3 — las microinteracciones: pulsar y soltar con su ritmo, lo destructivo que no
# encoge, el interruptor único, el chevron que gira, lo que se despliega, la marca que late, el foco
# de teclado, y lo retirado que no puede volver (`auditarComponentesMotion`).
if node --import ./scripts/resolver-vite.mjs scripts/test-motion-f3.mjs >/tmp/jc_motion_f3.log 2>&1; then
  ok "El Motion System, F3: microinteracciones y feedback — $(grep -c '✓' /tmp/jc_motion_f3.log) comprobaciones"
else
  fallo "Fallan las microinteracciones del Motion System (F3)"; grep '✗' /tmp/jc_motion_f3.log
fi
# Motion System F4 — los datos que cambian: las gráficas de Recharts gobernadas por el motor, la cifra
# que cuenta o se releva (nunca al aparecer, con su presupuesto), el vacío que entra y el cambio de
# periodo como transición de contenido.
if node --import ./scripts/resolver-vite.mjs scripts/test-motion-f4.mjs >/tmp/jc_motion_f4.log 2>&1; then
  ok "El Motion System, F4: datos dinámicos, cifras y gráficas — $(grep -c '✓' /tmp/jc_motion_f4.log) comprobaciones"
else
  fallo "Fallan los datos dinámicos del Motion System (F4)"; grep '✗' /tmp/jc_motion_f4.log
fi
if node --import ./scripts/resolver-vite.mjs scripts/test-motion-f5.mjs >/tmp/jc_motion_f5.log 2>&1; then
  ok "El Motion System, F5: física, gestos y touch — $(grep -c '✓' /tmp/jc_motion_f5.log) comprobaciones"
else
  fallo "Fallan los gestos del Motion System (F5)"; grep '✗' /tmp/jc_motion_f5.log
fi
if node --import ./scripts/resolver-vite.mjs scripts/test-motion-f6.mjs >/tmp/jc_motion_f6.log 2>&1; then
  ok "El Motion System, F6: profundidad, capas y z-index — $(grep -c '✓' /tmp/jc_motion_f6.log) comprobaciones"
else
  fallo "Falla la profundidad del Motion System (F6)"; grep '✗' /tmp/jc_motion_f6.log
fi
if node --import ./scripts/resolver-vite.mjs scripts/test-motion-f7.mjs >/tmp/jc_motion_f7.log 2>&1; then
  ok "El Motion System, F7: continuidad espacial y elementos compartidos — $(grep -c '✓' /tmp/jc_motion_f7.log) comprobaciones"
else
  fallo "Falla la continuidad del Motion System (F7)"; grep '✗' /tmp/jc_motion_f7.log
fi
if node --import ./scripts/resolver-vite.mjs scripts/test-motion-f8.mjs >/tmp/jc_motion_f8.log 2>&1; then
  ok "El Motion System, F8: física, muelles, estados del gesto y un solo dedo — $(grep -c '✓' /tmp/jc_motion_f8.log) comprobaciones"
else
  fallo "Falla la física del Motion System (F8)"; grep '✗' /tmp/jc_motion_f8.log
fi
if node --import ./scripts/resolver-vite.mjs scripts/test-motion-f9.mjs >/tmp/jc_motion_f9.log 2>&1; then
  ok "El Motion System, F9: estados, carga, errores de campo y avisos que salen — $(grep -c '✓' /tmp/jc_motion_f9.log) comprobaciones"
else
  fallo "Faltan los estados de interacción del Motion System (F9)"; grep '✗' /tmp/jc_motion_f9.log
fi
if node --import ./scripts/resolver-vite.mjs scripts/test-motion-f10.mjs >/tmp/jc_motion_f10.log 2>&1; then
  ok "El Motion System, F10: listas que no saltan, desplegables que crecen y lo que no puede volver — $(grep -c '✓' /tmp/jc_motion_f10.log) comprobaciones"
else
  fallo "Falla el diseño que cambia del Motion System (F10)"; grep '✗' /tmp/jc_motion_f10.log
fi
if node --import ./scripts/resolver-vite.mjs scripts/test-motion-f11.mjs >/tmp/jc_motion_f11.log 2>&1; then
  ok "El Motion System, F11: el orquestador, quién manda, el dedo, los grupos y que todo pase por él — $(grep -c '✓' /tmp/jc_motion_f11.log) comprobaciones"
else
  fallo "Falla el orquestador del Motion System (F11)"; grep '✗' /tmp/jc_motion_f11.log
fi
if node --import ./scripts/resolver-vite.mjs scripts/test-motion-f12.mjs >/tmp/jc_motion_f12.log 2>&1; then
  ok "El Motion System, F12: la accesibilidad del movimiento, el foco, los bucles y lo que dice sin moverse — $(grep -c '✓' /tmp/jc_motion_f12.log) comprobaciones"
else
  fallo "Falla la accesibilidad del Motion System (F12)"; grep '✗' /tmp/jc_motion_f12.log
fi
if node --import ./scripts/resolver-vite.mjs scripts/test-motion-f13.mjs >/tmp/jc_motion_f13.log 2>&1; then
  ok "El Motion System, F13: el coste de cada movimiento, lo caro declarado, la sombra que se funde y el monitor de fotogramas — $(grep -c '✓' /tmp/jc_motion_f13.log) comprobaciones"
else
  fallo "Falla el rendimiento del Motion System (F13)"; grep '✗' /tmp/jc_motion_f13.log
fi
if node --import ./scripts/resolver-vite.mjs scripts/test-motion-f14.mjs >/tmp/jc_motion_f14.log 2>&1; then
  ok "El Motion System, F14: el lenguaje del movimiento —cada curva con su papel, cada duración en su talla, las parejas y lo equivalente al mismo ritmo— — $(grep -c '✓' /tmp/jc_motion_f14.log) comprobaciones"
else
  fallo "Falla el lenguaje del movimiento del Motion System (F14)"; grep '✗' /tmp/jc_motion_f14.log
fi
if node --import ./scripts/resolver-vite.mjs scripts/test-motion-f15.mjs >/tmp/jc_motion_f15.log 2>&1; then
  ok "El Motion System, F15: el movimiento en cada contexto físico —los cortes de verdad, las áreas seguras de los lados y del pie, girar sin dejar nada a medias, el teclado y los bordes del sistema— — $(grep -c '✓' /tmp/jc_motion_f15.log) comprobaciones"
else
  fallo "Falla el movimiento responsive del Motion System (F15)"; grep '✗' /tmp/jc_motion_f15.log
fi
if node --import ./scripts/resolver-vite.mjs scripts/test-motion-f16.mjs >/tmp/jc_motion_f16.log 2>&1; then
  ok "El Motion System, F16: los estados del sistema —lo que no se pudo cargar no se guarda, lo que no llega queda pendiente y se vuelve a mandar, los guardados de una clave en orden, sin conexión, el arranque que tarda o no carga, la sesión que caduca y la última petición gana— — $(grep -c '✓' /tmp/jc_motion_f16.log) comprobaciones"
else
  fallo "Fallan los estados del sistema del Motion System (F16)"; grep '✗' /tmp/jc_motion_f16.log
fi
if node --import ./scripts/resolver-vite.mjs scripts/test-motion-f17.mjs >/tmp/jc_motion_f17.log 2>&1; then
  ok "El Motion System, F17: los datos que cambian —la clase de cada cifra, la cuenta según cuánto cambia e interrumpida desde lo que se ve, los relevos agrupados, el valor final para el lector, las barras al mismo ritmo, el eje que no baila y el ranking que se filtra— — $(grep -c '✓' /tmp/jc_motion_f17.log) comprobaciones"
else
  fallo "Falla el motion de datos del Motion System (F17)"; grep '✗' /tmp/jc_motion_f17.log
fi
if node --import ./scripts/resolver-vite.mjs scripts/test-motion-f18.mjs >/tmp/jc_motion_f18.log 2>&1; then
  ok "El Motion System, F18: el sistema revisado como un todo —la auditoría total, el inventario, el ✓ que late al marcar y no al abrir, el icono que cambia sin saltar, las entradas que no se quedan puestas, el lenguaje familia por familia, los tokens de reserva, los guardarraíles y la inspección— — $(grep -c '✓' /tmp/jc_motion_f18.log) comprobaciones"
else
  fallo "Falla el pulido y el lenguaje del Motion System (F18)"; grep '✗' /tmp/jc_motion_f18.log
fi
# Motion System F19 — el QA: la matriz (cada fila buscada en su archivo), la regresión de las diecinueve
# fases, las primitivas por sus propiedades, los tokens, los @keyframes, el mapa contra el CSS, las
# máquinas de estado enteras, los muelles con valores imposibles, las capas contra los imports de verdad y
# la cámara lenta. Lo que necesita fotogramas está en la sección «MS F19» del recorrido.
if node --import ./scripts/resolver-vite.mjs scripts/test-motion-f19.mjs >/tmp/jc_motion_f19.log 2>&1; then
  ok "El Motion System, F19: el QA del sistema entero —la matriz con su prueba, la regresión de cada fase, las primitivas por sus propiedades, los tokens y los @keyframes sin un fallo, el mapa contra el CSS, las máquinas de estado recorridas, los muelles imposibles, las capas y la cámara lenta— — $(grep -c '✓' /tmp/jc_motion_f19.log) comprobaciones"
else
  fallo "Falla el QA del Motion System (F19)"; grep '✗' /tmp/jc_motion_f19.log
fi
if node --import ./scripts/resolver-vite.mjs scripts/test-motion-f20.mjs >/tmp/jc_motion_f20.log 2>&1; then
  ok "El Motion System, F20: el sellado —el mapa definitivo, una sola fuente por categoría, nada repetido ni muerto, el legado retirado, los diecinueve contratos con su garantía, los diez antipatrones cazados, los tokens y los muelles revisados, la última búsqueda del código y MOTION SYSTEM — SEALED calculado— — $(grep -c '✓' /tmp/jc_motion_f20.log) comprobaciones"
else
  fallo "Falla el sellado del Motion System (F20)"; grep '✗' /tmp/jc_motion_f20.log
fi
if node --import ./scripts/resolver-vite.mjs scripts/test-safari.mjs >/tmp/jc_safari.log 2>&1; then
  ok "El barrido de Safari (SF F1) — $(grep -c '✓' /tmp/jc_safari.log) comprobaciones"
else
  fallo "Falla el barrido de Safari"; grep '✗' /tmp/jc_safari.log
fi

# NAVO F1 — atrás vuelve de donde viniste, no al área a la que pertenece el
# módulo. Una pila real en vez de `areaActual.id`, que era la línea del fallo.
if node --import ./scripts/resolver-vite.mjs scripts/test-navegacion.mjs >/tmp/jc_navorigen.log 2>&1; then
  ok "Navegación por origen (NAVO F1) — $(grep -c '✓' /tmp/jc_navorigen.log) comprobaciones"
else
  fallo "Falla la navegación por origen"; grep '✗' /tmp/jc_navorigen.log
fi

# FIT F1 — la fundación de Fitness (Entrega 4). Lo que más se vigila no es lo que
# se ha construido, sino lo que NO se ha duplicado: las fotos de progreso ya son
# `saludFotos` y las habilidades ya son `calistenia`.
if node --import ./scripts/resolver-vite.mjs scripts/test-fitness.mjs >/tmp/jc_fitness.log 2>&1; then
  ok "Fundación de Fitness (FIT F1) — $(grep -c '✓' /tmp/jc_fitness.log) comprobaciones"
else
  fallo "Falla la fundación de Fitness"; grep '✗' /tmp/jc_fitness.log
fi

# FIT F2 — el catálogo maestro de ejercicios. Las cuatro validaciones del
# apartado 29 que no se pueden mirar a ojo con cien fichas: ids únicos,
# porcentajes que suman 100, referencias que existen y ni un enlace inventado.
if node --import ./scripts/resolver-vite.mjs scripts/test-ejercicios.mjs >/tmp/jc_ejercicios.log 2>&1; then
  ok "Catálogo maestro de ejercicios (FIT F2) — $(grep -c '✓' /tmp/jc_ejercicios.log) comprobaciones"
else
  fallo "Falla el catálogo de ejercicios"; grep '✗' /tmp/jc_ejercicios.log
fi

# FIT F3 — el constructor de entrenamientos. Lo que más se vigila es el apartado
# 28, que el propio enunciado marca como CRÍTICO: `Exercise` es el catálogo y
# `WorkoutExercise` la configuración dentro de UNA rutina. Y el ida y vuelta:
# un normalizador que no conoce un campo lo BORRA en la siguiente carga.
if node --import ./scripts/resolver-vite.mjs scripts/test-constructor.mjs >/tmp/jc_constructor.log 2>&1; then
  ok "Constructor de entrenamientos (FIT F3) — $(grep -c '✓' /tmp/jc_constructor.log) comprobaciones"
else
  fallo "Falla el constructor de entrenamientos"; grep '✗' /tmp/jc_constructor.log
fi

# FIT F4 — la gestión de plantillas propias. Lo que más se vigila es el apartado
# 7, que el enunciado pide comprobar EXPLÍCITAMENTE: editar la copia no puede
# tocar el original — y para eso cada LÍNEA necesita su propio id, no solo el
# plan.
if node --import ./scripts/resolver-vite.mjs scripts/test-plantillas.mjs >/tmp/jc_plantillas.log 2>&1; then
  ok "Tus plantillas (FIT F4) — $(grep -c '✓' /tmp/jc_plantillas.log) comprobaciones"
else
  fallo "Falla la gestión de plantillas"; grep '✗' /tmp/jc_plantillas.log
fi

# Fitness 3/8 — las rutinas cíclicas (1 a 30 días) y la biblioteca de plantillas: lo
# predeterminado conservado con sus ids, el ciclo, activar y cambiar sin perder nada,
# en uso, borrar una plantilla de la rutina activa (días a descanso), la papelera sin
# pisar asignaciones y la guardia de versión. El prompt 3 §14, en Node.
if node --import ./scripts/resolver-vite.mjs scripts/test-rutinas-ciclicas.mjs >/tmp/jc_rutinas_ciclicas.log 2>&1; then
  ok "Rutinas y plantillas (Fitness 3/8) — $(grep -c '✓' /tmp/jc_rutinas_ciclicas.log) comprobaciones"
else
  fallo "Fallan las rutinas cíclicas"; grep '✗' /tmp/jc_rutinas_ciclicas.log
fi

# 🔓 Fitness 4/8 — cumplimiento, descansos y recuperación: la caducidad por dos
# entrenamientos posteriores (D-02), los catorce casos del prompt 4, una sesión por
# fecha, «Completar entrenamiento» (D-03) y la migración M1, todo con fechas fijas.
if node --import ./scripts/resolver-vite.mjs scripts/test-cumplimiento-fitness.mjs >/tmp/jc_cumplimiento.log 2>&1; then
  ok "Cumplimiento y recuperación (Fitness 4/8) — $(grep -c '✓' /tmp/jc_cumplimiento.log) comprobaciones"
else
  fallo "Falla el cumplimiento de Fitness"; grep '✗' /tmp/jc_cumplimiento.log
fi

# 🔓 Fitness 5/8 — la progresión: Manual, Progresivo y Experto, el interruptor por
# línea, la comparación por plantilla y línea, las medias repeticiones y la M2.
if node --import ./scripts/resolver-vite.mjs scripts/test-progresion-fitness.mjs >/tmp/jc_progresion_fit.log 2>&1; then
  ok "Progresión (Fitness 5/8) — $(grep -c '✓' /tmp/jc_progresion_fit.log) comprobaciones"
else
  fallo "Falla la progresión de Fitness"; grep '✗' /tmp/jc_progresion_fit.log
fi

# 🔓 Fitness 6/8 — las anotaciones por ejercicio: la nota de la última vez de esa
# línea, las antiguas, el historial, las líneas repetidas, las copias y lo de antes.
if node --import ./scripts/resolver-vite.mjs scripts/test-anotaciones-fitness.mjs >/tmp/jc_anotaciones_fit.log 2>&1; then
  ok "Anotaciones (Fitness 6/8) — $(grep -c '✓' /tmp/jc_anotaciones_fit.log) comprobaciones"
else
  fallo "Fallan las anotaciones de Fitness"; grep '✗' /tmp/jc_anotaciones_fit.log
fi

# 🔓 Fitness 7/8 — historial y estadísticas: los periodos y sus límites, la fórmula
# del cumplimiento, la racha, el calendario del mes, el detalle de un día, el
# historial de cada plantilla y la evolución por plantilla (sin contar nada dos veces).
if node --import ./scripts/resolver-vite.mjs scripts/test-disciplina-fitness.mjs >/tmp/jc_disciplina_fit.log 2>&1; then
  ok "Historial y estadísticas (Fitness 7/8) — $(grep -c '✓' /tmp/jc_disciplina_fit.log) comprobaciones"
else
  fallo "Fallan el historial y las estadísticas de Fitness"; grep '✗' /tmp/jc_disciplina_fit.log
fi

# 🔓 Fitness 8/8 — la integración: las siete fases sobre el mismo escenario, la racha
# de Fitness y la global de entrenamiento idénticas (una sola fuente), el calendario
# unificado (sin perder lo del de Progreso), sesiones antiguas y el versionado.
if node --import ./scripts/resolver-vite.mjs scripts/test-integracion-final-fitness.mjs >/tmp/jc_integracion_final_fit.log 2>&1; then
  ok "Integración final de Fitness (Fitness 8/8) — $(grep -c '✓' /tmp/jc_integracion_final_fit.log) comprobaciones"
else
  fallo "Falla la integración final de Fitness"; grep '✗' /tmp/jc_integracion_final_fit.log
fi

# FIT F5 — la biblioteca de planificaciones. Lo que más se vigila son dos cosas
# que el enunciado subraya: que cada plan esté compuesto por ejercicios que
# EXISTEN en el catálogo de la F2 (las 297 líneas, una a una) y que personalizar
# uno no toque el original — lo que él llama "MUY IMPORTANTE".
if node --import ./scripts/resolver-vite.mjs scripts/test-planes.mjs >/tmp/jc_planes.log 2>&1; then
  ok "Biblioteca de planificaciones (FIT F5) — $(grep -c '✓' /tmp/jc_planes.log) comprobaciones"
else
  fallo "Falla la biblioteca de planificaciones"; grep '✗' /tmp/jc_planes.log
fi

# FIT F6 — Tu Plan. Lo que más se vigila: que el estado «Completado» NO salga de
# ningún día (sin historial de sesiones no se puede afirmar, apartado 8), que la
# semana funcione con planes de 2 a 7 días y con una plantilla suya de una sola
# sesión, y que sin fecha de activación no se invente una semana (apartado 16).
if node --import ./scripts/resolver-vite.mjs scripts/test-tu-plan.mjs >/tmp/jc_tuplan.log 2>&1; then
  ok "Tu Plan (FIT F6) — $(grep -c '✓' /tmp/jc_tuplan.log) comprobaciones"
else
  fallo "Falla Tu Plan"; grep '✗' /tmp/jc_tuplan.log
fi

# FIT F7 — el motor de entrenamiento en vivo. Lo que más se vigila: que el
# cronómetro salga de MARCAS DE TIEMPO (hay una comprobación que simula bloquear
# el móvil diez minutos), que planificado y realizado no se pisen, que una serie
# del plan se OMITA en vez de destruirse, y que sustituir un ejercicio no toque
# ni el plan ni la plantilla — lo que el apartado 26 marca como MUY IMPORTANTE.
if node --import ./scripts/resolver-vite.mjs scripts/test-entrenamiento.mjs >/tmp/jc_entreno.log 2>&1; then
  ok "Entrenamiento en vivo (FIT F7) — $(grep -c '✓' /tmp/jc_entreno.log) comprobaciones"
else
  fallo "Falla el motor de entrenamiento en vivo"; grep '✗' /tmp/jc_entreno.log
fi

# FIT F9 — la UX avanzada del entrenamiento en vivo. Lo que más se vigila: que
# no rehaga el motor de la F7, que el descanso (ahora dentro de la sesión)
# sobreviva al guardado, que planificado y realizado sigan separados y que el
# sonido y la vibración pasen por el motor de audio y no por la pantalla.
if node --import ./scripts/resolver-vite.mjs scripts/test-entrenamiento-ux.mjs >/tmp/jc_entreno_ux.log 2>&1; then
  ok "UX del entrenamiento en vivo (FIT F9) — $(grep -c '✓' /tmp/jc_entreno_ux.log) comprobaciones"
else
  fallo "Falla la UX del entrenamiento en vivo"; grep '✗' /tmp/jc_entreno_ux.log
fi

# FIT F21 — qué ejercicios sostienen un rango muscular. Lo que más se vigila: que se
# use el porcentaje DEL MÚSCULO que se mira (no el del ejercicio entero), que la
# participación no se sume entre ejercicios, y que los que no tienen datos vayan aparte.
# FIT F29 — el análisis avanzado por ejercicio. Lo que más se vigila: que NO se cree una
# lógica de progreso nueva (todo sale de la F11 y llega por la F12), que no se guarde
# nada, que el periodo filtre la gráfica y NO el historial ni el rango, que el selector de
# métrica no aparezca con una sola métrica y que al cambiarla cambie la unidad, y que un
# ejercicio archivado conserve sus resultados y sus fechas.
if node --import ./scripts/resolver-vite.mjs scripts/test-detalle-ejercicio.mjs >/tmp/jc_detalle_ejercicio.log 2>&1; then
  ok "Análisis por ejercicio (FIT F29) — $(grep -c '✓' /tmp/jc_detalle_ejercicio.log) comprobaciones"
else
  fallo "Falla el análisis por ejercicio"; grep '✗' /tmp/jc_detalle_ejercicio.log
fi

# FIT F30 — el sistema avanzado de objetivos. Lo que más se vigila: que NO se prediga
# nada —ni «te quedan 3 semanas», ni una fecha, ni una velocidad—, que una HABILIDAD no
# tenga porcentaje ni gráfico, que una sesión posterior PEOR no descomplete un objetivo,
# que el duplicado avise y sin confirmar no escriba, y que crear un objetivo NO mueva ni
# un punto del rango.
if node --import ./scripts/resolver-vite.mjs scripts/test-objetivos-fitness.mjs >/tmp/jc_objetivos_fitness.log 2>&1; then
  ok "Objetivos avanzados (FIT F30) — $(grep -c '✓' /tmp/jc_objetivos_fitness.log) comprobaciones"
else
  fallo "Fallan los objetivos avanzados"; grep '✗' /tmp/jc_objetivos_fitness.log
fi

# FIT F31 — la consistencia y la actividad de entrenamiento. Lo que más se vigila: que un
# día sin sesión diga «sin entrenamiento registrado» y NUNCA «descanso» sin que lo diga el
# plan, que no haya ni un porcentaje ni una puntuación (tampoco «133 %» con sesiones de
# más), que la racha NO sea de aquí, y los cuatro fallos de antes que destapó: «7 días»
# que eran ocho, un segundo catálogo de periodos, la «última» sesión que era la primera
# y una sesión sin fecha que se mudaba a hoy (o que, repetida, contaba doble).
if node --import ./scripts/resolver-vite.mjs scripts/test-actividad-entrenamiento.mjs >/tmp/jc_actividad_entrenamiento.log 2>&1; then
  ok "Actividad de entrenamiento (FIT F31) — $(grep -c '✓' /tmp/jc_actividad_entrenamiento.log) comprobaciones"
else
  fallo "Falla la actividad de entrenamiento"; grep '✗' /tmp/jc_actividad_entrenamiento.log
fi

# FIT F32 — la planificación semanal avanzada. Lo que más se vigila: que ningún día diga
# «Descanso» (apartado 5, y la palabra cambia también en la F6 y la F31), que un día
# planificado sin registro no sea un fallo, que cambiar de plan NO reescriba la semana pasada
# (C-39, `planesAnteriores`), que una sesión se relacione con su día POR IDS y conserve su
# origen, que la librería no recorra la semana por su cuenta (la pide a `semanaDelPlan`, F6)
# y el fallo de la F5 que lo impedía: los días de un plan de la biblioteca nacían con un id
# ALEATORIO en cada carga.
if node --import ./scripts/resolver-vite.mjs scripts/test-planificacion-semanal.mjs >/tmp/jc_planificacion_semanal.log 2>&1; then
  ok "Planificación semanal (FIT F32) — $(grep -c '✓' /tmp/jc_planificacion_semanal.log) comprobaciones"
else
  fallo "Falla la planificación semanal"; grep '✗' /tmp/jc_planificacion_semanal.log
fi

# FIT F33 — la sustitución avanzada de ejercicios. Lo que más se vigila: los cuatro niveles
# con el ejemplo del apartado 5 tal cual (mancuernas muy similar, máquina similar, flexiones
# alternativa), que en casa no se proponga una máquina, que «no tengo barra» quite lo que la
# necesita, que 3 × 10 no pase a 3 × 10 s sin avisar, que sustituir NO toque el plan, la
# plantilla, el catálogo, el historial, el progreso, el objetivo ni el rango, y que la F7,
# la F9 y el constructor le pidan todo a este motor en vez de tener el suyo.
if node --import ./scripts/resolver-vite.mjs scripts/test-sustitucion.mjs >/tmp/jc_sustitucion.log 2>&1; then
  ok "Sustitución de ejercicios (FIT F33) — $(grep -c '✓' /tmp/jc_sustitucion.log) comprobaciones"
else
  fallo "Falla la sustitución de ejercicios"; grep '✗' /tmp/jc_sustitucion.log
fi

# FIT F34 — la biblioteca y la ficha de un ejercicio. Lo que más se vigila: que la búsqueda
# encuentre por músculo, material y agarre con acentos o sin ellos, que los filtros se combinen
# y «Limpiar filtros» devuelva todo, que la progresión de la planche salga como la del
# enunciado, que las alternativas SEAN las de la F33 y lo personal el de la F29 (sin recalcular
# nada), que un ejercicio sin datos no invente rango ni progreso, que los favoritos no pasen a
# las variantes, que un archivado no se pueda añadir y que un dato corrupto no rompa la lista.
if node --import ./scripts/resolver-vite.mjs scripts/test-biblioteca-ejercicios.mjs >/tmp/jc_biblioteca_ejercicios.log 2>&1; then
  ok "Biblioteca de ejercicios (FIT F34) — $(grep -c '✓' /tmp/jc_biblioteca_ejercicios.log) comprobaciones"
else
  fallo "Falla la biblioteca de ejercicios"; grep '✗' /tmp/jc_biblioteca_ejercicios.log
fi

# FIT F35 — la calidad del catálogo. Lo que más se vigila: que se valide EN BRUTO (el
# normalizador corrige en silencio: «beginner» pasa a principiante y «Casa» desaparece), que
# cada una de las 36 reglas pueda saltar con su caso, que el build PARE con un error y NO con un
# aviso, que la validación no reciba los datos del usuario, que un ejercicio archivado siga en el
# histórico con su nombre y no se proponga, y que no haya copias de las listas centrales.
if node --import ./scripts/resolver-vite.mjs scripts/test-validacion-catalogo.mjs >/tmp/jc_validacion_catalogo.log 2>&1; then
  ok "Calidad y validación del catálogo (FIT F35) — $(grep -c '✓' /tmp/jc_validacion_catalogo.log) comprobaciones"
else
  fallo "Falla la validación del catálogo"; grep '✗' /tmp/jc_validacion_catalogo.log
fi

# FIT F45 — pulido final, QA y release. Lo que más se vigila: que cada casilla de la lista del
# release (apartado 58) nombre una prueba que EXISTE —una suite que este script ejecuta o una marca
# del recorrido de Chromium—; que el informe final diga «con problemas pendientes» mientras quede
# algo real (el iPhone de verdad, lo que decide Josué) y «con fallos» si una casilla se pone roja; y
# el arreglo de la fase: «Empezar» en un entrenamiento que ya está en curso lo continúa, sin una
# segunda sesión. La regresión completa en un iPhone pequeño y en escritorio, en el recorrido.
if node --import ./scripts/resolver-vite.mjs scripts/test-release-fitness.mjs >/tmp/jc_release_fitness.log 2>&1; then
  ok "Release de Fitness (FIT F45) — $(grep -c '✓' /tmp/jc_release_fitness.log) comprobaciones"
else
  fallo "Falla el release de Fitness"; grep '✗' /tmp/jc_release_fitness.log
fi

# FIT F44 — limpieza arquitectónica y deuda técnica. Lo que más se vigila: que el mapa de capas
# cubra todo lo que la aplicación importa de Fitness; que ningún motor importe una pantalla ni la
# capa visual; que no haya un ciclo de imports, un `catch` vacío sin motivo, un `console.log`, una
# pantalla tocando el almacenamiento, una dependencia de otro módulo sin declarar, dos nombres
# iguales con dos significados, una coma decimal escrita a mano ni una exportación que no use
# nadie; y que lo retirado (el segundo buscador de sustitutos, los descansos de la F7, los alias)
# no vuelva.
if node --import ./scripts/resolver-vite.mjs scripts/test-arquitectura-fitness.mjs >/tmp/jc_arquitectura_fitness.log 2>&1; then
  ok "Arquitectura de Fitness (FIT F44) — $(grep -c '✓' /tmp/jc_arquitectura_fitness.log) comprobaciones"
else
  fallo "Falla la arquitectura de Fitness"; grep '✗' /tmp/jc_arquitectura_fitness.log
fi

# FIT F43 — auditoría funcional integral. No prueba ningún motor por separado: los ENCADENA con las
# mismas funciones que llaman las pantallas —explorar → crear → planificar → entrenar → guardar →
# historial → progreso → rango → objetivo → foto → comparar— pasando por la puerta de carga entre
# paso y paso; las cinco consistencias (53-57); cero, uno, pocos y muchos datos; y «volver» al
# contexto anterior. Los flujos de pantalla (46-50), en el recorrido de Chromium.
if node --import ./scripts/resolver-vite.mjs scripts/test-auditoria-fitness.mjs >/tmp/jc_auditoria_fitness.log 2>&1; then
  ok "Auditoría funcional de Fitness (FIT F43) — $(grep -c '✓' /tmp/jc_auditoria_fitness.log) comprobaciones"
else
  fallo "Falla la auditoría funcional de Fitness"; grep '✗' /tmp/jc_auditoria_fitness.log
fi

# FIT F42 — auditoría visual y acabado. Lo que más se vigila: que ninguna pantalla de Fitness se
# salga de su escala (letra, pesos, radios, espaciado, mayúsculas, un solo espaciado de letra); que
# no haya un emoji haciendo de icono ni un color escrito a mano; que el acento como TEXTO llegue a
# 4,5:1 con los doce acentos en los dos temas (`acentoLegible`); que las hojas, los filtros y los
# selectores salgan de un sitio (`HOJA`, `piezasFitness.jsx`); una fecha con un formato por papel
# (`fechasFitness.js`); una palabra por concepto; cifras tabulares; y que la capa visual no toque
# ni un motor. Lo que calcula el navegador, en el recorrido de Chromium.
if node --import ./scripts/resolver-vite.mjs scripts/test-acabado-fitness.mjs >/tmp/jc_acabado_fitness.log 2>&1; then
  ok "Acabado visual de Fitness (FIT F42) — $(grep -c '✓' /tmp/jc_acabado_fitness.log) comprobaciones"
else
  fallo "Falla el acabado visual de Fitness"; grep '✗' /tmp/jc_acabado_fitness.log
fi

# FIT F41 — persistencia, recuperación y resiliencia. Lo que más se vigila: que lo que la puerta
# de carga no entiende —una sesión sin id, dos copias distintas de la misma, un objetivo sin
# ejercicio— se APARTE con su original en vez de perderse en el siguiente guardado; que la
# versión de la F1 tenga dónde migrar (con copia, validando ids y sin tocar lo que había si algo
# falla); que un guardado sin espacio lo diga con el texto del apartado 34; que Fitness entre en
# la exportación global (las fotos solo sin PIN); y que ninguna pantalla se caiga con datos
# corruptos. Recargar, cerrar e interrumpir de verdad, en el recorrido de Chromium.
if node --import ./scripts/resolver-vite.mjs scripts/test-persistencia-fitness.mjs >/tmp/jc_persistencia_fitness.log 2>&1; then
  ok "Persistencia de Fitness (FIT F41) — $(grep -c '✓' /tmp/jc_persistencia_fitness.log) comprobaciones"
else
  fallo "Falla la persistencia de Fitness"; grep '✗' /tmp/jc_persistencia_fitness.log
fi

# FIT F40 — rendimiento. Lo que más se vigila: que el historial de rangos que ya no se calcula
# entero día a día dé EXACTAMENTE lo mismo que calcularlo entero (apartado 59), que su caché se
# tire al clasificar un ejercicio, que el panel de Rangos y el centro de Progreso quepan en su
# presupuesto con 600 sesiones (antes, casi tres segundos), y que ningún campo del entrenamiento
# en vivo vuelva a guardar Fitness entero en cada tecla. Cuántas veces se guarda al escribir un
# peso, y la navegación con 400 sesiones y 1 000 fotos, lo mide el recorrido en Chromium.
if node --import ./scripts/resolver-vite.mjs scripts/test-rendimiento-fitness.mjs >/tmp/jc_rendimiento_fitness.log 2>&1; then
  ok "Rendimiento de Fitness (FIT F40) — $(grep -c '✓' /tmp/jc_rendimiento_fitness.log) comprobaciones"
else
  fallo "Falla el rendimiento de Fitness"; grep '✗' /tmp/jc_rendimiento_fitness.log
fi

# FIT F39 — accesibilidad, estados límite y robustez. Lo que más se vigila: que ninguna pantalla
# de Fitness enseñe NaN, undefined, Invalid Date, un porcentaje imposible o un id técnico con
# datos de un usuario nuevo o CORRUPTOS (pasados por la puerta de carga de verdad), que un
# entrenamiento que se quedó abierto días no «dure» 72 horas, que cada una de las quince
# pantallas del apartado 57 diga qué hace con sus seis estados, y que cada hoja se use con el
# teclado. ⚠️ Lo de «nada roto a la vista» vale además para TODA la aplicación: lo comprueba
# el banco de renderizado entero (smoke-vistas.jsx).
if node --import ./scripts/resolver-vite.mjs scripts/test-robustez-fitness.mjs >/tmp/jc_robustez_fitness.log 2>&1; then
  ok "Robustez y accesibilidad de Fitness (FIT F39) — $(grep -c '✓' /tmp/jc_robustez_fitness.log) comprobaciones"
else
  fallo "Falla la robustez de Fitness"; grep '✗' /tmp/jc_robustez_fitness.log
fi
if node scripts/smoke.mjs test-robustez-fitness.jsx >/tmp/jc_robustez_render.log 2>&1; then
  ok "Fitness con datos corruptos, pintado (FIT F39) — $(grep -c '✓' /tmp/jc_robustez_render.log) comprobaciones"
else
  fallo "Alguna pantalla de Fitness se rompe con datos corruptos"; grep '✗' /tmp/jc_robustez_render.log
fi

# FIT F38 — la UX móvil e iPhone. Lo que más se vigila: que cada campo de número abra su
# teclado sin autocorrector, que cada hoja quepa en la pantalla visible del iPhone y deje
# sitio a la barra de inicio, que las miniaturas se carguen cuando se ven, que no haya
# gestos escondidos, que el revisor de accesibilidad pase también por los componentes, y que
# «Última vez» salga de la F11 sin rellenar ni una serie.
if node --import ./scripts/resolver-vite.mjs scripts/test-movil-fitness.mjs >/tmp/jc_movil_fitness.log 2>&1; then
  ok "UX móvil e iPhone de Fitness (FIT F38) — $(grep -c '✓' /tmp/jc_movil_fitness.log) comprobaciones"
else
  fallo "Falla la UX móvil de Fitness"; grep '✗' /tmp/jc_movil_fitness.log
fi

# FIT F37 — las microinteracciones de Fitness. Lo que más se vigila: que cada duración
# declarada sea la escrita en index.css y caiga en el rango del apartado 2, una sola curva,
# ni un rastro de transform, ni un exceso (duraciones largas, `transition-all`, rebotes,
# confeti), que un guardado que falla se DIGA con su «Reintentar» y que subir de rango se
# enseñe solo con una subida de verdad.
if node --import ./scripts/resolver-vite.mjs scripts/test-feedback-fitness.mjs >/tmp/jc_feedback_fitness.log 2>&1; then
  ok "Microinteracciones y feedback de Fitness (FIT F37) — $(grep -c '✓' /tmp/jc_feedback_fitness.log) comprobaciones"
else
  fallo "Fallan las microinteracciones de Fitness"; grep '✗' /tmp/jc_feedback_fitness.log
fi

# FIT F36 — la integración global del sistema fitness. Lo que más se vigila: que cada
# pregunta tenga UNA función (y ningún nombre dos significados), que cada puerta entre
# pantallas esté cableada de verdad —historial → ejercicio y foto → entrenamiento no lo
# estaban—, que la sesión guarde el peso corporal de su día para no reescribir el rango
# del pasado, que un archivado conserve progreso, rango, objetivos y reparto muscular,
# y que guardar recalcule todo sin dejar ni un derivado guardado.
if node --import ./scripts/resolver-vite.mjs scripts/test-integracion-fitness.mjs >/tmp/jc_integracion_fitness.log 2>&1; then
  ok "Integración global de Fitness (FIT F36) — $(grep -c '✓' /tmp/jc_integracion_fitness.log) comprobaciones"
else
  fallo "Falla la integración de Fitness"; grep '✗' /tmp/jc_integracion_fitness.log
fi

# FIT F28 — la integración completa del progreso físico. Lo que más se vigila: que NO
# exista ninguna métrica que mezcle dos sistemas —«fotos + fuerza + rangos = 82 %» es el
# ejemplo que prohíbe el apartado 10—, que cada bloque lea de UN solo motor, que el
# periodo filtre lo que se ve y no toque ni el rango ni los objetivos, que la línea
# temporal se derive y no se guarde, y que un error en Fotos no esconda los
# entrenamientos.
if node --import ./scripts/resolver-vite.mjs scripts/test-resumen-progreso.mjs >/tmp/jc_resumen_progreso.log 2>&1; then
  ok "Integración del progreso físico (FIT F28) — $(grep -c '✓' /tmp/jc_resumen_progreso.log) comprobaciones"
else
  fallo "Falla la integración del progreso"; grep '✗' /tmp/jc_resumen_progreso.log
fi

# FIT F27 — el comparador. Lo que más se vigila: que NO se escriba una segunda
# comparación (la de la F26 se importa), que el rótulo «Antes» viaje con la foto al
# intercambiar los lados, que sin etiqueta de orientación no se afirme nada del encuadre,
# que el swipe no se coma el divisor, que el zoom de un lado no mueva el otro, que una
# foto borrada cierre la comparación en vez de romperla, y que ni un texto hable del
# cuerpo. Y que el comparador NO vuelva a firmar las URLs que la galería ya tiene.
if node --import ./scripts/resolver-vite.mjs scripts/test-comparador-fotos.mjs >/tmp/jc_comparador_fotos.log 2>&1; then
  ok "Comparador de progreso físico (FIT F27) — $(grep -c '✓' /tmp/jc_comparador_fotos.log) comprobaciones"
else
  fallo "Falla el comparador de fotos"; grep '✗' /tmp/jc_comparador_fotos.log
fi

# FIT F26 — el progreso físico en fotos. Lo que más se vigila: que NO exista una
# segunda lista de fotos (son `saludFotos` desde la Fase 3), que no se guarde ninguna
# URL firmada —caducan en una hora—, que toda foto sea privada y ninguna salga hacia
# una API externa, que la comparación diga solo las dos fechas y el tiempo entre ellas,
# y que una foto que no se puede leer NO se lleve por delante la galería entera.
if node --import ./scripts/resolver-vite.mjs scripts/test-fotos-progreso.mjs >/tmp/jc_fotos_progreso.log 2>&1; then
  ok "Progreso físico en fotos (FIT F26) — $(grep -c '✓' /tmp/jc_fotos_progreso.log) comprobaciones"
else
  fallo "Falla el progreso en fotos"; grep '✗' /tmp/jc_fotos_progreso.log
fi

# FIT F25 — el resumen de la pantalla de Rangos. Lo que más se vigila: que no se guarde
# ningún «dashboard summary», que la cobertura y la confianza sean las del motor y no
# una segunda fórmula, que sin historial no se invente una tendencia, que con la cola
# vacía no quede una tarjeta de tarea pendiente, y que un grupo destacado NUNCA diga
# «Sin datos» de tendencia —eso es lo que se reserva para un grupo sin datos—.
if node --import ./scripts/resolver-vite.mjs scripts/test-resumen-rangos.mjs >/tmp/jc_resumen_rangos.log 2>&1; then
  ok "Resumen inteligente de rangos (FIT F25) — $(grep -c '✓' /tmp/jc_resumen_rangos.log) comprobaciones"
else
  fallo "Falla el resumen de rangos"; grep '✗' /tmp/jc_resumen_rangos.log
fi

# FIT F24 — la priorización de la clasificación. Lo que más se vigila: que la cola no
# la calcule ninguna pantalla ni se guarde en `fitness`, que los umbrales de «datos
# suficientes» sean los de la F19 y no unos nuevos, que un ejercicio con sesiones reales
# NO se pida clasificar, y que saltar uno no le asigne un nivel arbitrario.
if node --import ./scripts/resolver-vite.mjs scripts/test-cola-clasificacion.mjs >/tmp/jc_cola_clasificacion.log 2>&1; then
  ok "Priorización de la clasificación (FIT F24) — $(grep -c '✓' /tmp/jc_cola_clasificacion.log) comprobaciones"
else
  fallo "Falla la priorización de la clasificación"; grep '✗' /tmp/jc_cola_clasificacion.log
fi

# FIT F23 — el objetivo del siguiente rango. Lo que más se vigila: que el progreso se
# mida ENTRE los dos umbrales (no score/máximo), que los puntos que faltan solo se
# afirmen con datos reales detrás, y que NINGÚN texto convierta esos puntos en kilos
# ni en repeticiones — el score combina varias métricas.
if node --import ./scripts/resolver-vite.mjs scripts/test-siguiente-rango.mjs >/tmp/jc_siguiente_rango.log 2>&1; then
  ok "Objetivo del siguiente rango (FIT F23) — $(grep -c '✓' /tmp/jc_siguiente_rango.log) comprobaciones"
else
  fallo "Falla el objetivo del siguiente rango"; grep '✗' /tmp/jc_siguiente_rango.log
fi

# FIT F22 — el historial de rangos. Lo que más se vigila: que no se invente ni un
# punto, que un cambio solo exista si cambió el RANGO (no el score), que el pasado
# conserve su confianza baja, y que borrar la sesión que causó una subida se lleve
# esa subida por delante — sin una línea de invalidación, porque no se guarda nada.
if node --import ./scripts/resolver-vite.mjs scripts/test-historial-rangos.mjs >/tmp/jc_historial_rangos.log 2>&1; then
  ok "Historial y evolución de rangos (FIT F22) — $(grep -c '✓' /tmp/jc_historial_rangos.log) comprobaciones"
else
  fallo "Falla el historial de rangos"; grep '✗' /tmp/jc_historial_rangos.log
fi

if node --import ./scripts/resolver-vite.mjs scripts/test-contribucion-muscular.mjs >/tmp/jc_contribucion.log 2>&1; then
  ok "Contribución a los rangos musculares (FIT F21) — $(grep -c '✓' /tmp/jc_contribucion.log) comprobaciones"
else
  fallo "Falla la contribución muscular"; grep '✗' /tmp/jc_contribucion.log
fi

# FIT F20 — la explicación de un rango. Lo que más se vigila: que NO se prometa una
# cifra («te faltan 5 kg»), que no se compare con un pasado que no existe, y que la
# métrica sea la del ejercicio (segundos en un isométrico, nunca kilos).
if node --import ./scripts/resolver-vite.mjs scripts/test-explicacion-rangos.mjs >/tmp/jc_explicacion_rangos.log 2>&1; then
  ok "Explicación de rangos (FIT F20) — $(grep -c '✓' /tmp/jc_explicacion_rangos.log) comprobaciones"
else
  fallo "Falla la explicación de rangos"; grep '✗' /tmp/jc_explicacion_rangos.log
fi

# FIT F19 — el motor de rangos. Lo que más se vigila: que una mala sesión NO baje el
# rango, que una sola sesión no sustituya de golpe la estimación, y que borrar o editar
# una sesión se note en la siguiente lectura (no hay rangos guardados).
if node --import ./scripts/resolver-vite.mjs scripts/test-motor-rangos.mjs >/tmp/jc_motor_rangos.log 2>&1; then
  ok "Motor de rangos (FIT F19) — $(grep -c '✓' /tmp/jc_motor_rangos.log) comprobaciones"
else
  fallo "Falla el motor de rangos"; grep '✗' /tmp/jc_motor_rangos.log
fi

# FIT F18 — el detalle de un grupo muscular. Lo que más se vigila: que los ejercicios
# salgan del CATÁLOGO (no de una lista a mano), que la tendencia sea la de la F11, que un
# subgrupo sin datos no reciba rango, y que un ejercicio borrado no rompa la pantalla.
if node --import ./scripts/resolver-vite.mjs scripts/test-detalle-muscular.mjs >/tmp/jc_detalle_muscular.log 2>&1; then
  ok "Detalle de rankings musculares (FIT F18) — $(grep -c '✓' /tmp/jc_detalle_muscular.log) comprobaciones"
else
  fallo "Falla el detalle muscular"; grep '✗' /tmp/jc_detalle_muscular.log
fi

# FIT F17 — el cuestionario de clasificación. Lo que más se vigila: que una estimación
# NO gane a una sesión real (ni siquiera cuando la sesión sale peor), que no toque el
# historial, y que la confianza de contestar una pregunta nunca sea alta.
if node --import ./scripts/resolver-vite.mjs scripts/test-clasificacion.mjs >/tmp/jc_clasificacion.log 2>&1; then
  ok "Clasificación por cuestionario (FIT F17) — $(grep -c '✓' /tmp/jc_clasificacion.log) comprobaciones"
else
  fallo "Falla la clasificación de ejercicios"; grep '✗' /tmp/jc_clasificacion.log
fi

# FIT F16 — la pantalla de Rangos. Lo que más se vigila: que la pantalla NO calcule
# (ni umbrales ni fórmulas dentro de la vista) y que no aparezca un dato falso —un rango
# global con dos ejercicios, un grupo sin datos con rango, o un contador de clasificados
# que cuente series sin marcar.
if node --import ./scripts/resolver-vite.mjs scripts/test-pantalla-rangos.mjs >/tmp/jc_pantalla_rangos.log 2>&1; then
  ok "Pantalla de Rangos (FIT F16) — $(grep -c '✓' /tmp/jc_pantalla_rangos.log) comprobaciones"
else
  fallo "Falla la pantalla de Rangos"; grep '✗' /tmp/jc_pantalla_rangos.log
fi

# FIT F15 — la base de Rangos. Lo que más se vigila: que sin datos sea «Sin Rango»
# y no el rango 1, que un grupo sin entrenar no cuente como cero, que un ejercicio
# aislado no dé rango global, y que un mal día no baje el rango.
if node --import ./scripts/resolver-vite.mjs scripts/test-rangos.mjs >/tmp/jc_rangos.log 2>&1; then
  ok "Sistema base de rangos (FIT F15) — $(grep -c '✓' /tmp/jc_rangos.log) comprobaciones"
else
  fallo "Falla el sistema de rangos"; grep '✗' /tmp/jc_rangos.log
fi

# FIT F14 — los objetivos de rendimiento. Lo que más se vigila: el criterio literal
# (15 dominadas hasta «✓ Objetivo conseguido»), que sin datos no sea 0 %, que la
# unidad dependa del ejercicio y que eliminar un objetivo no toque entrenamientos.
if node --import ./scripts/resolver-vite.mjs scripts/test-objetivos-progreso.mjs >/tmp/jc_objetivos.log 2>&1; then
  ok "Objetivos de rendimiento (FIT F14) — $(grep -c '✓' /tmp/jc_objetivos.log) comprobaciones"
else
  fallo "Fallan los objetivos de rendimiento"; grep '✗' /tmp/jc_objetivos.log
fi

# FIT F13 — el progreso por grupos musculares. Lo que más se vigila: que un grupo
# sin entrenar sea «Sin datos» y nunca «Descenso», que cada ejercicio cuente según
# su porcentaje, que un solo ejercicio no decida un grupo con varios, y que no se
# afirme nada del músculo con datos de rendimiento.
if node --import ./scripts/resolver-vite.mjs scripts/test-progreso-muscular.mjs >/tmp/jc_progreso_mus.log 2>&1; then
  ok "Progreso por grupos musculares (FIT F13) — $(grep -c '✓' /tmp/jc_progreso_mus.log) comprobaciones"
else
  fallo "Falla el progreso por grupos musculares"; grep '✗' /tmp/jc_progreso_mus.log
fi

# FIT F12 — Fitness → Progreso. Lo que más se vigila: que la pantalla no tenga
# matemática propia (todo sale de la F11), que diga lo mismo que el historial, y
# que la gráfica no mezcle métricas ni rompa con 0, 1, 2 o muchos puntos.
if node --import ./scripts/resolver-vite.mjs scripts/test-progreso-ejercicios.mjs >/tmp/jc_progreso_ej.log 2>&1; then
  ok "Progreso por ejercicio (FIT F12) — $(grep -c '✓' /tmp/jc_progreso_ej.log) comprobaciones"
else
  fallo "Falla el progreso por ejercicio"; grep '✗' /tmp/jc_progreso_ej.log
fi

# FIT F11 — la progresión. Lo que más se vigila: los siete casos del apartado 38,
# que variantes y medidas distintas NO se comparen, que las series incompletas no
# penalicen y que ningún cálculo toque las sesiones guardadas.
if node --import ./scripts/resolver-vite.mjs scripts/test-progresion.mjs >/tmp/jc_progresion.log 2>&1; then
  ok "Progresión del rendimiento (FIT F11) — $(grep -c '✓' /tmp/jc_progresion.log) comprobaciones"
else
  fallo "Falla la progresión del rendimiento"; grep '✗' /tmp/jc_progresion.log
fi

# FIT F10 — el historial. Lo que más se vigila: que solo entren las sesiones
# completadas, que no cuente nada por su cuenta (dice lo mismo que la F8), que los
# filtros se combinen y se limpien, y que eliminar vaya a la papelera.
if node --import ./scripts/resolver-vite.mjs scripts/test-historial.mjs >/tmp/jc_historial.log 2>&1; then
  ok "Historial de entrenamientos (FIT F10) — $(grep -c '✓' /tmp/jc_historial.log) comprobaciones"
else
  fallo "Falla el historial de entrenamientos"; grep '✗' /tmp/jc_historial.log
fi

# FIT F8 — la finalización y el guardado. Lo que más se vigila: que el guardado
# sea IDEMPOTENTE (se pulsa cinco veces y hay UNA sesión), que una serie cuente
# solo si él la marcó, que el volumen NO salga cuando no se puede calcular —unas
# dominadas a peso corporal no son 0 kg— y que completar un entrenamiento no
# toque ni el plan ni la plantilla (apartado 24).
if node --import ./scripts/resolver-vite.mjs scripts/test-finalizacion.mjs >/tmp/jc_final.log 2>&1; then
  ok "Finalización del entrenamiento (FIT F8) — $(grep -c '✓' /tmp/jc_final.log) comprobaciones"
else
  fallo "Falla la finalización del entrenamiento"; grep '✗' /tmp/jc_final.log
fi

# SC F1 — scroll, cabeceras fijas y el acordeón que dejaba un hueco en el iPhone.
# Los tres los reportó Josué usando la aplicación, y los tres tenían una causa
# real: la cabecera no era `sticky`, la banda no existía y al elemento de rejilla
# del acordeón le faltaba `min-height: 0`.
if node --import ./scripts/resolver-vite.mjs scripts/test-scroll-cabecera.mjs >/tmp/jc_scroll.log 2>&1; then
  ok "Scroll, cabeceras y acordeones (SC F1) — $(grep -c '✓' /tmp/jc_scroll.log) comprobaciones"
else
  fallo "Falla el scroll/cabeceras"; grep '✗' /tmp/jc_scroll.log
fi

# DIST F2 — la auditoría de la reorganización: la aplicación se mide contra el
# árbol que escribió Josué, no solo contra sí misma.
if node --import ./scripts/resolver-vite.mjs scripts/test-auditoria-dist.mjs >/tmp/jc_auditdist.log 2>&1; then
  ok "Auditoría de la reorganización (DIST F2) — $(grep -c '✓' /tmp/jc_auditdist.log) comprobaciones"
else
  fallo "Falla la auditoría de la reorganización"; grep '✗' /tmp/jc_auditdist.log
fi

# AS F2 — quitar no es eliminar: los usos en los DOS módulos antes de borrar.
if node --import ./scripts/resolver-vite.mjs scripts/test-usos-asignatura.mjs >/tmp/jc_usosasig.log 2>&1; then
  ok "Usos y eliminación de asignaturas (AS F2) — $(grep -c '✓' /tmp/jc_usosasig.log) comprobaciones"
else
  fallo "Falla la eliminación de asignaturas"; grep '✗' /tmp/jc_usosasig.log
fi

# AS F1 — el catálogo compartido de asignaturas entre Horario y Estudio.
if node --import ./scripts/resolver-vite.mjs scripts/test-asignaturas-compartidas.mjs >/tmp/jc_asigcomp.log 2>&1; then
  ok "Asignaturas compartidas (AS F1) — $(grep -c '✓' /tmp/jc_asigcomp.log) comprobaciones"
else
  fallo "Falla el catálogo compartido de asignaturas"; grep '✗' /tmp/jc_asigcomp.log
fi

# GE F2 — el solapamiento falso del Horario: duplicar dejaba dos horarios
# activos con las mismas clases, así que cada clase se resolvía dos veces.
if node --import ./scripts/resolver-vite.mjs scripts/test-solapamientos-horario.mjs >/tmp/jc_solapes.log 2>&1; then
  ok "Solapamientos del horario (GE F2) — $(grep -c '✓' /tmp/jc_solapes.log) comprobaciones"
else
  fallo "Falla la detección de solapamientos del horario"; grep '✗' /tmp/jc_solapes.log
fi

# GE F1 — tareas (marcar, desmarcar, eliminar), Día sin duplicar Productividad
# y los tres macros de Nutrición en una sola fila.
if node --import ./scripts/resolver-vite.mjs scripts/test-gestion-tareas.mjs >/tmp/jc_gestion.log 2>&1; then
  ok "Gestión: tareas, Día y macros (GE F1) — $(grep -c '✓' /tmp/jc_gestion.log) comprobaciones"
else
  fallo "Falla la gestión de tareas o la fila de macros"; grep '✗' /tmp/jc_gestion.log
fi

# NAV F3 — el Álbum dentro de Relación: fotos reales en su propio bucket
# privado, con el camino guardado (nunca una URL firmada, que caduca).
if node --import ./scripts/resolver-vite.mjs scripts/test-album-relacion.mjs >/tmp/jc_album.log 2>&1; then
  ok "Álbum de Relación (NAV F3) — $(grep -c '✓' /tmp/jc_album.log) comprobaciones"
else
  fallo "Falla el Álbum de Relación"; grep '✗' /tmp/jc_album.log
fi

# NAV F2 — «Estilo de hombre» pasa a llamarse «Imagen personal». Comprueba que
# no quede el nombre viejo en nada que se lea, y que NI UN ID se haya tocado.
if node --import ./scripts/resolver-vite.mjs scripts/test-renombrado-estilo.mjs >/tmp/jc_renombre.log 2>&1; then
  ok "Renombrado a «Imagen personal» (NAV F2) — $(grep -c '✓' /tmp/jc_renombre.log) comprobaciones"
else
  fallo "Falla el renombrado del apartado de estilo"; grep '✗' /tmp/jc_renombre.log
fi

# NAV F4 — eliminar una tarea desde la fila (ya existía, pero escondida en el
# detalle) y el icono de Hábitos, que era la llama de Rachas.
if node --import ./scripts/resolver-vite.mjs scripts/test-tareas-habitos.mjs >/tmp/jc_tarhab.log 2>&1; then
  ok "Tareas y Hábitos (NAV F4) — $(grep -c '✓' /tmp/jc_tarhab.log) comprobaciones"
else
  fallo "Falla el borrado de tareas o el icono de Hábitos"; grep '✗' /tmp/jc_tarhab.log
fi

# NAV F1 — la nueva arquitectura (Vida/Gestión/Bienestar/Además) y el apartado
# Números, que agrupa Estadísticas, Predicciones y Logros sin reescribirlas.
if node --import ./scripts/resolver-vite.mjs scripts/test-numeros-navegacion.mjs >/tmp/jc_numeros.log 2>&1; then
  ok "Navegación y Números (NAV F1) — $(grep -c '✓' /tmp/jc_numeros.log) comprobaciones"
else
  fallo "Falla la navegación o el apartado Números"; grep '✗' /tmp/jc_numeros.log
fi

# Fase 1B (asistentes) — las correlaciones, las tarjetas, la puntuación y la predicción con los
# datos de verdad: días y no asignaturas (CX-11), Fitness y no la calistenia (CX-09, CX-12), «hace
# N días» por días de calendario (CX-14) y Progreso reconociendo el Diario (CX-15). Comprueba
# VALORES: la única prueba que tenían las correlaciones era que devolvieran un objeto.
if node --import ./scripts/resolver-vite.mjs scripts/test-correlaciones-metricas.mjs >/tmp/jc_f1b.log 2>&1; then
  ok "Datos y métricas: correlaciones, tarjetas y fechas (Fase 1B) — $(grep -c '✓' /tmp/jc_f1b.log) comprobaciones"
else
  fallo "Falla un cálculo de las correlaciones, las tarjetas o las fechas relativas"; grep '✗' /tmp/jc_f1b.log
fi

# Fase 1C — lo que la auditoría adversarial encontró en la 1B: dejar de registrar entrenamientos
# no fabrica una diferencia de ánimo (CX-09), el ánimo es un entero del 1 al 5, los ids según el
# contrato de la puerta de carga, «Tu entrenamiento» de Imagen personal lee Fitness, «Primer PR»
# se puede conseguir (y lo conseguido se conserva), lo fechado en el futuro no es «hoy» y «hoy»
# cambia a medianoche. Y lo que se VE de todo ello, pintado con react-dom/server.
if node --import ./scripts/resolver-vite.mjs scripts/test-correcciones-1c.mjs >/tmp/jc_f1c.log 2>&1; then
  ok "Correcciones finales tras la auditoría (Fase 1C) — $(grep -c '✓' /tmp/jc_f1c.log) comprobaciones"
else
  fallo "Falla una corrección de la Fase 1C (correlación, Imagen personal, Primer PR o fechas)"; grep '✗' /tmp/jc_f1c.log
fi
if node scripts/smoke.mjs test-correcciones-1c.jsx >/tmp/jc_f1c_vista.log 2>&1; then
  ok "Lo que se ve de la Fase 1C (Mis datos, Logros y Estadísticas) — $(grep -c '✓' /tmp/jc_f1c_vista.log) comprobaciones"
else
  fallo "Una pantalla de la Fase 1C no enseña lo que debe"; grep '✗' /tmp/jc_f1c_vista.log
fi

# Fase 2 (asistentes) — los chatbots deterministas: el núcleo de comprensión (normalizar, fechas,
# intenciones, contexto, aclaraciones, límites) y los cinco asistentes de la categoría 1 (Sueño,
# Fitness, Nutrición, Estudios, Productividad). Comprueba las cifras contra las funciones de cada
# módulo, la lista blanca de datos, que ningún archivo del chat alcance la IA generativa ni la red,
# y que Imagen personal y los 12 paneles de IA siguen sin tocar (DA-09, DA-12).
if node --import ./scripts/resolver-vite.mjs scripts/test-motor-conversacion.mjs >/tmp/jc_chat_motor.log 2>&1; then
  ok "Chatbots: el núcleo conversacional determinista (Fase 2) — $(grep -c '✓' /tmp/jc_chat_motor.log) comprobaciones"
else
  fallo "Falla el núcleo de los chatbots (comprensión, fechas, contexto o límites)"; grep '✗' /tmp/jc_chat_motor.log
fi
if node --import ./scripts/resolver-vite.mjs scripts/test-asistentes-chat.mjs >/tmp/jc_chat_asist.log 2>&1; then
  ok "Chatbots: los cinco asistentes de la categoría 1 (Fase 2) — $(grep -c '✓' /tmp/jc_chat_asist.log) comprobaciones"
else
  fallo "Falla un asistente (una cifra, la privacidad, un límite o la ausencia de IA generativa)"; grep '✗' /tmp/jc_chat_asist.log
fi
# v3.161.2 — integración: la duración del sueño en minutos exactos en todas partes, los despertares sin
# contestar como null, el análisis de las últimas noches registradas y los botones de aclaración atados
# a su pregunta.
if node --import ./scripts/resolver-vite.mjs scripts/test-integracion-chatbots.mjs >/tmp/jc_chat_integ.log 2>&1; then
  ok "Chatbots: integración (duración exacta, despertares null, últimas noches, botones caducados) — $(grep -c '✓' /tmp/jc_chat_integ.log) comprobaciones"
else
  fallo "Falla la integración de los chatbots (duración, nulos de Sueño, últimas noches o botones de aclaración)"; grep '✗' /tmp/jc_chat_integ.log
fi

# Ajustes · Perfil — la foto de perfil y el nombre de los saludos.
if node --import ./scripts/resolver-vite.mjs scripts/test-foto-perfil.mjs >/tmp/jc_fotoperfil.log 2>&1; then
  ok "Ajustes: foto de perfil y saludos — $(grep -c '✓' /tmp/jc_fotoperfil.log) comprobaciones"
else
  fallo "Falla la foto de perfil o el nombre de los saludos"; grep '✗' /tmp/jc_fotoperfil.log
fi

# Entrega 3 · F46 — Estudios: integración, cierre y auditoría final del bloque.
if node --import ./scripts/resolver-vite.mjs scripts/test-cierre-estudios.mjs >/tmp/jc_cierrees.log 2>&1; then
  ok "Estudios: integración y cierre (E3 F46) — $(grep -c '✓' /tmp/jc_cierrees.log) comprobaciones"
else
  fallo "Falla el cierre de Estudios (E3 F46)"; grep '✗' /tmp/jc_cierrees.log
fi

# Entrega 3 · F45 — Estudios: apps de aprendizaje, plantillas, objetivos y actividades.
if node --import ./scripts/resolver-vite.mjs scripts/test-apps-aprendizaje.mjs >/tmp/jc_apps5.log 2>&1; then
  ok "Estudios: apps de aprendizaje (E3 F45) — $(grep -c '✓' /tmp/jc_apps5.log) comprobaciones"
else
  fallo "Fallan las apps de aprendizaje (E3 F45)"; grep '✗' /tmp/jc_apps5.log
fi

# Entrega 3 · F44 — Estudios: exámenes, entregas y fechas académicas.
if node --import ./scripts/resolver-vite.mjs scripts/test-fechas-academicas.mjs >/tmp/jc_fechas.log 2>&1; then
  ok "Estudios: exámenes, entregas y fechas (E3 F44) — $(grep -c '✓' /tmp/jc_fechas.log) comprobaciones"
else
  fallo "Fallan las fechas académicas (E3 F44)"; grep '✗' /tmp/jc_fechas.log
fi

# Entrega 3 · F43 — Estudios: asignaturas, temario y gestión académica.
if node --import ./scripts/resolver-vite.mjs scripts/test-asignaturas.mjs >/tmp/jc_asig.log 2>&1; then
  ok "Estudios: asignaturas y temario (E3 F43) — $(grep -c '✓' /tmp/jc_asig.log) comprobaciones"
else
  fallo "Falla el sistema de asignaturas (E3 F43)"; grep '✗' /tmp/jc_asig.log
fi

# Entrega 3 · F41 — Estudios: el home tipo teléfono y la arquitectura en árbol.
if node --import ./scripts/resolver-vite.mjs scripts/test-estudios-apps.mjs >/tmp/jc_esapps.log 2>&1; then
  ok "Estudios: el home y el árbol (E3 F41-F42) — $(grep -c '✓' /tmp/jc_esapps.log) comprobaciones"
else
  fallo "Falla el home o el árbol de Estudios (E3 F41-F42)"; grep '✗' /tmp/jc_esapps.log
fi

# Entrega 3 · F40 — Nutrición: el cierre, la QA y el informe final.
if node --import ./scripts/resolver-vite.mjs scripts/test-cierre-nutricion.mjs >/tmp/jc_cierrenu.log 2>&1; then
  ok "Nutrición: cierre y QA (E3 F40) — $(grep -c '✓' /tmp/jc_cierrenu.log) comprobaciones"
else
  fallo "Falla el cierre de Nutrición (E3 F40)"; grep '✗' /tmp/jc_cierrenu.log
fi

# Entrega 3 · F39 — Nutrición: la inteligencia y el análisis.
if node --import ./scripts/resolver-vite.mjs scripts/test-inteligencia-nutricion.mjs >/tmp/jc_intnu.log 2>&1; then
  ok "Nutrición: inteligencia y análisis (E3 F39) — $(grep -c '✓' /tmp/jc_intnu.log) comprobaciones"
else
  fallo "Falla la inteligencia nutricional (E3 F39)"; grep '✗' /tmp/jc_intnu.log
fi

# Entrega 3 · F38 — Nutrición: las estadísticas y la evolución.
if node --import ./scripts/resolver-vite.mjs scripts/test-estadisticas-nutricion.mjs >/tmp/jc_statsnu.log 2>&1; then
  ok "Nutrición: estadísticas y evolución (E3 F38) — $(grep -c '✓' /tmp/jc_statsnu.log) comprobaciones"
else
  fallo "Fallan las estadísticas de Nutrición (E3 F38)"; grep '✗' /tmp/jc_statsnu.log
fi

# Entrega 3 · F37 — Nutrición: la base de alimentos, los propios y los favoritos.
if node --import ./scripts/resolver-vite.mjs scripts/test-mis-alimentos.mjs >/tmp/jc_misalim.log 2>&1; then
  ok "Nutrición: alimentos propios y favoritos (E3 F37) — $(grep -c '✓' /tmp/jc_misalim.log) comprobaciones"
else
  fallo "Fallan los alimentos propios (E3 F37)"; grep '✗' /tmp/jc_misalim.log
fi

# Entrega 3 · F36 — Nutrición: el registro de alimentos.
if node --import ./scripts/resolver-vite.mjs scripts/test-alimentos.mjs >/tmp/jc_alim.log 2>&1; then
  ok "Nutrición: el registro de alimentos (E3 F36) — $(grep -c '✓' /tmp/jc_alim.log) comprobaciones"
else
  fallo "Falla el registro de alimentos (E3 F36)"; grep '✗' /tmp/jc_alim.log
fi

# Entrega 3 · F35 — Nutrición: los objetivos nutricionales.
if node --import ./scripts/resolver-vite.mjs scripts/test-objetivos-nutricion.mjs >/tmp/jc_nuobj.log 2>&1; then
  ok "Nutrición: los objetivos (E3 F35) — $(grep -c '✓' /tmp/jc_nuobj.log) comprobaciones"
else
  fallo "Fallan los objetivos de Nutrición (E3 F35)"; grep '✗' /tmp/jc_nuobj.log
fi

# Entrega 3 · F34 — Nutrición: el sistema de días e historial.
if node --import ./scripts/resolver-vite.mjs scripts/test-nutricion-dias.mjs >/tmp/jc_nudias.log 2>&1; then
  ok "Nutrición: el sistema de días (E3 F34) — $(grep -c '✓' /tmp/jc_nudias.log) comprobaciones"
else
  fallo "Falla el sistema de días de Nutrición (E3 F34)"; grep '✗' /tmp/jc_nudias.log
fi

# Entrega 3 · F33 — Nutrición: el rediseño del apartado.
if node --import ./scripts/resolver-vite.mjs scripts/test-nutricion.mjs >/tmp/jc_nutricion.log 2>&1; then
  ok "Nutrición: rediseño del apartado (E3 F33) — $(grep -c '✓' /tmp/jc_nutricion.log) comprobaciones"
else
  fallo "Falla el apartado Nutrición (E3 F33)"; grep '✗' /tmp/jc_nutricion.log
fi

# Entrega 3 · F32 — Sueño: la ventana móvil de 7 días.
if node --import ./scripts/resolver-vite.mjs scripts/test-sueno-grafica.mjs >/tmp/jc_suenograf.log 2>&1; then
  ok "Sueño: la ventana móvil de 7 días (E3 F32) — $(grep -c '✓' /tmp/jc_suenograf.log) comprobaciones"
else
  fallo "Falla la ventana móvil de Sueño (E3 F32)"; grep '✗' /tmp/jc_suenograf.log
fi

# Entrega 3 · F31 — Sueño: el registro simple.
if node --import ./scripts/resolver-vite.mjs scripts/test-sueno.mjs >/tmp/jc_sueno.log 2>&1; then
  ok "Sueño: registro simple (E3 F31) — $(grep -c '✓' /tmp/jc_sueno.log) comprobaciones"
else
  fallo "Falla el registro de Sueño (E3 F31)"; grep '✗' /tmp/jc_sueno.log
fi

# Entrega 3 · F30 — el apartado Bienestar.
if node --import ./scripts/resolver-vite.mjs scripts/test-bienestar.mjs >/tmp/jc_bienestar.log 2>&1; then
  ok "Bienestar: rediseño del apartado (E3 F30) — $(grep -c '✓' /tmp/jc_bienestar.log) comprobaciones"
else
  fallo "Falla el apartado Bienestar (E3 F30)"; grep '✗' /tmp/jc_bienestar.log
fi

# Entrega 3 · F29 — Productividad: integración global.
if node --import ./scripts/resolver-vite.mjs scripts/test-integracion-pr.mjs >/tmp/jc_intpr.log 2>&1; then
  ok "Productividad: integración global (E3 F29) — $(grep -c '✓' /tmp/jc_intpr.log) comprobaciones"
else
  fallo "Falla la integración de Productividad (E3 F29)"; grep '✗' /tmp/jc_intpr.log
fi

# Entrega 3 · F28 — Productividad: Rutinas.
if node --import ./scripts/resolver-vite.mjs scripts/test-rutinas.mjs >/tmp/jc_rutinas.log 2>&1; then
  ok "Productividad: Rutinas (E3 F28) — $(grep -c '✓' /tmp/jc_rutinas.log) comprobaciones"
else
  fallo "Falla la mini-app Rutinas (E3 F28)"; grep '✗' /tmp/jc_rutinas.log
fi

# Entrega 3 · F27 — Productividad: Metas + Objetivos.
if node --import ./scripts/resolver-vite.mjs scripts/test-metas-objetivos.mjs >/tmp/jc_metasobj.log 2>&1; then
  ok "Productividad: Metas + Objetivos (E3 F27) — $(grep -c '✓' /tmp/jc_metasobj.log) comprobaciones"
else
  fallo "Fallan Metas y Objetivos (E3 F27)"; grep '✗' /tmp/jc_metasobj.log
fi

# Entrega 3 · F26 — Productividad: Tareas.
if node --import ./scripts/resolver-vite.mjs scripts/test-tareas.mjs >/tmp/jc_tareas.log 2>&1; then
  ok "Productividad: Tareas (E3 F26) — $(grep -c '✓' /tmp/jc_tareas.log) comprobaciones"
else
  fallo "Falla la mini-app Tareas (E3 F26)"; grep '✗' /tmp/jc_tareas.log
fi

# Entrega 3 · F25 — Productividad: Pomodoro.
if node --import ./scripts/resolver-vite.mjs scripts/test-pomodoro.mjs >/tmp/jc_pomodoro.log 2>&1; then
  ok "Productividad: Pomodoro (E3 F25) — $(grep -c '✓' /tmp/jc_pomodoro.log) comprobaciones"
else
  fallo "Falla la mini-app Pomodoro (E3 F25)"; grep '✗' /tmp/jc_pomodoro.log
fi

# Entrega 3 · F24 — Productividad: Hábitos.
if node --import ./scripts/resolver-vite.mjs scripts/test-habitos.mjs >/tmp/jc_habitos.log 2>&1; then
  ok "Productividad: Hábitos (E3 F24) — $(grep -c '✓' /tmp/jc_habitos.log) comprobaciones"
else
  fallo "Falla la mini-app Hábitos (E3 F24)"; grep '✗' /tmp/jc_habitos.log
fi

# Entrega 3 · F23 — Productividad como lanzador de mini-apps.
if node --import ./scripts/resolver-vite.mjs scripts/test-productividad-launcher.mjs >/tmp/jc_pr1.log 2>&1; then
  ok "Productividad: el lanzador (E3 F23) — $(grep -c '✓' /tmp/jc_pr1.log) comprobaciones"
else
  fallo "Falla el lanzador de Productividad (E3 F23)"; grep '✗' /tmp/jc_pr1.log
fi

# Entrega 3 · F22 — Biblioteca: integración y experiencia global.
if node --import ./scripts/resolver-vite.mjs scripts/test-biblioteca-global.mjs >/tmp/jc_blglobal.log 2>&1; then
  ok "Biblioteca: integración global (E3 F22) — $(grep -c '✓' /tmp/jc_blglobal.log) comprobaciones"
else
  fallo "Falla la integración de la Biblioteca (E3 F22)"; grep '✗' /tmp/jc_blglobal.log
fi

# v3.151.0 — Biblioteca: editar una nota (Josué, 2026-10-17).
if node --import ./scripts/resolver-vite.mjs scripts/test-notas.mjs >/tmp/jc_notas.log 2>&1; then
  ok "Biblioteca: editar una nota (v3.151.0) — $(grep -c '✓' /tmp/jc_notas.log) comprobaciones"
else
  fallo "Falla editar una nota de la Biblioteca (v3.151.0)"; grep '✗' /tmp/jc_notas.log
fi

# 2026-10-18 — Estudios: editar un examen (la tarjeta de exámenes no tenía cómo).
if node --import ./scripts/resolver-vite.mjs scripts/test-editar-examenes.mjs >/tmp/jc_editar_examenes.log 2>&1; then
  ok "Estudios: editar un examen — $(grep -c '✓' /tmp/jc_editar_examenes.log) comprobaciones"
else
  fallo "Falla editar un examen de Estudios"; grep '✗' /tmp/jc_editar_examenes.log
fi

# 2026-10-18 — Mente: Cumpleaños, la cuarta sección.
if node --import ./scripts/resolver-vite.mjs scripts/test-cumpleanos.mjs >/tmp/jc_cumpleanos.log 2>&1; then
  ok "Mente: Cumpleaños — $(grep -c '✓' /tmp/jc_cumpleanos.log) comprobaciones"
else
  fallo "Falla Cumpleaños (Mente)"; grep '✗' /tmp/jc_cumpleanos.log
fi

# 2026-10-18 · P1 — el selector de fotos y archivos de toda la aplicación.
if node --import ./scripts/resolver-vite.mjs scripts/test-seleccion-archivos.mjs >/tmp/jc_seleccion.log 2>&1; then
  ok "P1: selección de fotos y archivos — $(grep -c '✓' /tmp/jc_seleccion.log) comprobaciones"
else
  fallo "Falla la selección de fotos y archivos (P1)"; grep '✗' /tmp/jc_seleccion.log
fi

# 2026-10-18 · P2 — el objetivo diario de agua y su jarra (Nutrición → Agua).
if node --import ./scripts/resolver-vite.mjs scripts/test-agua-nutricion.mjs >/tmp/jc_agua.log 2>&1; then
  ok "P2: objetivo de agua y jarra — $(grep -c '✓' /tmp/jc_agua.log) comprobaciones"
else
  fallo "Falla el objetivo de agua (P2)"; grep '✗' /tmp/jc_agua.log
fi

# 2026-10-18 · P3 — la IA que todavía no está disponible: «Estamos preparando algo nuevo».
if node --import ./scripts/resolver-vite.mjs scripts/test-disponibilidad-ia.mjs >/tmp/jc_ia_disp.log 2>&1; then
  ok "P3: IA no disponible, sin mensajes técnicos — $(grep -c '✓' /tmp/jc_ia_disp.log) comprobaciones"
else
  fallo "Falla la disponibilidad de la IA (P3)"; grep '✗' /tmp/jc_ia_disp.log
fi

# 2026-10-18 · P4 — la tarjeta de progreso de Inicio y el rectángulo del foco (iPhone y iPad).
if node --import ./scripts/resolver-vite.mjs scripts/test-bugs-movil-p4.mjs >/tmp/jc_p4.log 2>&1; then
  ok "P4: tarjeta de progreso y rectángulo del foco — $(grep -c '✓' /tmp/jc_p4.log) comprobaciones"
else
  fallo "Falla la P4 (tarjeta de progreso o rectángulo del foco)"; grep '✗' /tmp/jc_p4.log
fi

# 2026-10-18 · Inicio — la foto de perfil junto al saludo y la fila «+ Añadir».
if node scripts/test-inicio-cabecera.mjs >/tmp/jc_inicio_cab.log 2>&1; then
  ok "Inicio: foto de perfil y fila «+ Añadir» — $(grep -c '✓' /tmp/jc_inicio_cab.log) comprobaciones"
else
  fallo "Falla la cabecera de Inicio (foto de perfil o «+ Añadir»)"; grep '✗' /tmp/jc_inicio_cab.log
fi

# Entrega 3 · F21 — Biblioteca: Colecciones.
if node --import ./scripts/resolver-vite.mjs scripts/test-colecciones.mjs >/tmp/jc_cols.log 2>&1; then
  ok "Biblioteca: Colecciones (E3 F21) — $(grep -c '✓' /tmp/jc_cols.log) comprobaciones"
else
  fallo "Falla la mini-app Colecciones (E3 F21)"; grep '✗' /tmp/jc_cols.log
fi

# Entrega 3 · F20 — Biblioteca: Documentos.
if node --import ./scripts/resolver-vite.mjs scripts/test-documentos.mjs >/tmp/jc_docs.log 2>&1; then
  ok "Biblioteca: Documentos (E3 F20) — $(grep -c '✓' /tmp/jc_docs.log) comprobaciones"
else
  fallo "Falla la mini-app Documentos (E3 F20)"; grep '✗' /tmp/jc_docs.log
fi

# Entrega 3 · F19 — Biblioteca: Ideas.
if node --import ./scripts/resolver-vite.mjs scripts/test-ideas.mjs >/tmp/jc_ideas.log 2>&1; then
  ok "Biblioteca: Ideas (E3 F19) — $(grep -c '✓' /tmp/jc_ideas.log) comprobaciones"
else
  fallo "Falla la mini-app Ideas (E3 F19)"; grep '✗' /tmp/jc_ideas.log
fi

# Entrega 3 · F18 — Biblioteca: Guardados.
if node --import ./scripts/resolver-vite.mjs scripts/test-guardados.mjs >/tmp/jc_guardados.log 2>&1; then
  ok "Biblioteca: Guardados (E3 F18) — $(grep -c '✓' /tmp/jc_guardados.log) comprobaciones"
else
  fallo "Falla la mini-app Guardados (E3 F18)"; grep '✗' /tmp/jc_guardados.log
fi

# Entrega 3 · F17 — Biblioteca: Libros.
if node --import ./scripts/resolver-vite.mjs scripts/test-libros.mjs >/tmp/jc_libros.log 2>&1; then
  ok "Biblioteca: Libros (E3 F17) — $(grep -c '✓' /tmp/jc_libros.log) comprobaciones"
else
  fallo "Falla la mini-app Libros (E3 F17)"; grep '✗' /tmp/jc_libros.log
fi

# Entrega 3 · F16 — la Biblioteca como lanzador de seis mini-apps.
if node --import ./scripts/resolver-vite.mjs scripts/test-biblioteca.mjs >/tmp/jc_bib.log 2>&1; then
  ok "Biblioteca: el lanzador de mini-apps (E3 F16) — $(grep -c '✓' /tmp/jc_bib.log) comprobaciones"
else
  fallo "Falla el lanzador de la Biblioteca (E3 F16)"; grep '✗' /tmp/jc_bib.log
fi

# Entrega 3 · F15 — PWA, iPhone y aislamiento: la auditoría que cierra el bloque HC.
if node --import ./scripts/resolver-vite.mjs scripts/test-auditoria-pwa.mjs >/tmp/jc_pwa.log 2>&1; then
  ok "PWA, iPhone y auditoría final (E3 F15) — $(grep -c '✓' /tmp/jc_pwa.log) comprobaciones"
else
  fallo "Falla la auditoría de PWA (E3 F15)"; grep '✗' /tmp/jc_pwa.log
fi

# Entrega 3 · F14 — pulido: esqueletos, vacíos, errores y el revisor de las cinco pantallas.
if node --import ./scripts/resolver-vite.mjs scripts/test-pulido-hc.mjs >/tmp/jc_pul.log 2>&1; then
  ok "Pulido visual y UX (E3 F14) — $(grep -c '✓' /tmp/jc_pul.log) comprobaciones"
else
  fallo "Falla el pulido del bloque Hoy/Calendario (E3 F14)"; grep '✗' /tmp/jc_pul.log
fi

# Entrega 3 · F13 — estadísticas de planificación, contadas sin guardar nada.
if node --import ./scripts/resolver-vite.mjs scripts/test-estadisticas-plan.mjs >/tmp/jc_est.log 2>&1; then
  ok "Estadísticas de planificación (E3 F13) — $(grep -c '✓' /tmp/jc_est.log) comprobaciones"
else
  fallo "Fallan las estadísticas de planificación (E3 F13)"; grep '✗' /tmp/jc_est.log
fi

# Entrega 3 · F12 — calendarios externos: el archivo .ics y lo que necesita Josué.
if node --import ./scripts/resolver-vite.mjs scripts/test-calendarios-externos.mjs >/tmp/jc_cex.log 2>&1; then
  ok "Calendarios externos (E3 F12) — $(grep -c '✓' /tmp/jc_cex.log) comprobaciones"
else
  fallo "Fallan los calendarios externos (E3 F12)"; grep '✗' /tmp/jc_cex.log
fi

# Entrega 3 · F11 — los avisos de eventos y tareas, y lo que la plataforma no puede.
if node --import ./scripts/resolver-vite.mjs scripts/test-avisos-planificacion.mjs >/tmp/jc_avp.log 2>&1; then
  ok "Notificaciones y recordatorios (E3 F11) — $(grep -c '✓' /tmp/jc_avp.log) comprobaciones"
else
  fallo "Fallan los avisos de planificación (E3 F11)"; grep '✗' /tmp/jc_avp.log
fi

# Entrega 3 · F10 — la semana y las tareas que se repiten.
if node --import ./scripts/resolver-vite.mjs scripts/test-semana.mjs >/tmp/jc_sem.log 2>&1; then
  ok "Planificación y vista semanal (E3 F10) — $(grep -c '✓' /tmp/jc_sem.log) comprobaciones"
else
  fallo "Falla la vista semanal (E3 F10)"; grep '✗' /tmp/jc_sem.log
fi

# Entrega 3 · F9 — el ＋ compartido por Hoy, la Agenda y el Calendario.
if node --import ./scripts/resolver-vite.mjs scripts/test-acciones-hoy-agenda.mjs >/tmp/jc_aha.log 2>&1; then
  ok "Acciones rápidas Hoy/Agenda/Calendario (E3 F9) — $(grep -c '✓' /tmp/jc_aha.log) comprobaciones"
else
  fallo "Fallan las acciones rápidas (E3 F9)"; grep '✗' /tmp/jc_aha.log
fi

# Entrega 3 · F8 — el Calendario: las tareas con fecha, el resumen y crear desde ahí.
if node --import ./scripts/resolver-vite.mjs scripts/test-calendario-mes.mjs >/tmp/jc_cmes.log 2>&1; then
  ok "Calendario, vista temporal (E3 F8) — $(grep -c '✓' /tmp/jc_cmes.log) comprobaciones"
else
  fallo "Falla la vista temporal del Calendario (E3 F8)"; grep '✗' /tmp/jc_cmes.log
fi

# Entrega 3 · F7 — la agenda de un día: línea temporal, sin hora, ahora y próximo.
if node --import ./scripts/resolver-vite.mjs scripts/test-agenda-dia.mjs >/tmp/jc_agd.log 2>&1; then
  ok "Agenda de un día (E3 F7) — $(grep -c '✓' /tmp/jc_agd.log) comprobaciones"
else
  fallo "Falla la agenda del día (E3 F7)"; grep '✗' /tmp/jc_agd.log
fi

# Entrega 3 · F6 — Hoy: resumen del día, progreso y apuntes.
if node --import ./scripts/resolver-vite.mjs scripts/test-centro-dia.mjs >/tmp/jc_cdia.log 2>&1; then
  ok "Hoy, centro del día (E3 F6) — $(grep -c '✓' /tmp/jc_cdia.log) comprobaciones"
else
  fallo "Falla el centro del día (E3 F6)"; grep '✗' /tmp/jc_cdia.log
fi

# Entrega 3 · F5 — el borrado real de horarios y la jerarquía de Horario.
if node --import ./scripts/resolver-vite.mjs scripts/test-mis-horarios.mjs >/tmp/jc_mish.log 2>&1; then
  ok "Mis horarios y borrado real (E3 F5) — $(grep -c '✓' /tmp/jc_mish.log) comprobaciones"
else
  fallo "Falla la gestión de horarios (E3 F5)"; grep '✗' /tmp/jc_mish.log
fi

# Horarios · Fase 3 · Paso 1 — la capa de lectura de Mis horarios (estados, agenda, grupos y acciones).
if node --import ./scripts/resolver-vite.mjs scripts/test-estados-horario.mjs >/tmp/jc_estados_horario.log 2>&1; then
  ok "Estados de Mis horarios (Horarios F3 · paso 1) — $(grep -c '✓' /tmp/jc_estados_horario.log) comprobaciones"
else
  fallo "Falla la capa de lectura de Mis horarios (Horarios F3 · paso 1)"; grep '✗' /tmp/jc_estados_horario.log
fi
# Horarios · Fase 3 · Paso 2 — la comprobación de coincidencias al activar (calculada, sin guardar nada).
if node --import ./scripts/resolver-vite.mjs scripts/test-activar-horario.mjs >/tmp/jc_activar_horario.log 2>&1; then
  ok "Coincidencias al activar un horario (Horarios F3 · paso 2) — $(grep -c '✓' /tmp/jc_activar_horario.log) comprobaciones"
else
  fallo "Falla la comprobación de coincidencias al activar (Horarios F3 · paso 2)"; grep '✗' /tmp/jc_activar_horario.log
fi
# Horarios · Fase 3 — «Mis horarios» en Organización, pintado: catálogo, grupos, estados, «Editar» → editor de siempre.
if node scripts/smoke.mjs test-mis-horarios-vista.jsx >/tmp/jc_mis_horarios_vista.log 2>&1; then
  ok "Mis horarios en Organización, pintado (Horarios F3) — $(grep -c '✓' /tmp/jc_mis_horarios_vista.log) comprobaciones"
else
  fallo "Falla Mis horarios en Organización (Horarios F3)"; grep '✗' /tmp/jc_mis_horarios_vista.log
fi
# Horarios · Fase 3 · Paso 4 — las acciones de gestión: Activar (N-1), Desactivar, Archivar, Recuperar y Duplicar.
# Paso 5 — y crear un horario nuevo (desactivado), en la misma suite (sección 10).
if node --import ./scripts/resolver-vite.mjs scripts/test-gestion-horarios.mjs >/tmp/jc_gestion_horarios.log 2>&1; then
  ok "Acciones de gestión y creación de Mis horarios (Horarios F3 · pasos 4 y 5) — $(grep -c '✓' /tmp/jc_gestion_horarios.log) comprobaciones"
else
  fallo "Fallan las acciones de gestión o la creación de Mis horarios (Horarios F3 · pasos 4 y 5)"; grep '✗' /tmp/jc_gestion_horarios.log
fi
# Horarios · Fase 3 · Paso 6 — la vista Día: la línea de tiempo de la agenda conjunta, desde `resolverDia`.
if node scripts/smoke.mjs test-vista-dia-horario.jsx >/tmp/jc_vista_dia_horario.log 2>&1; then
  ok "Vista Día de Horario (Horarios F3 · paso 6) — $(grep -c '✓' /tmp/jc_vista_dia_horario.log) comprobaciones"
else
  fallo "Falla la vista Día de Horario (Horarios F3 · paso 6)"; grep '✗' /tmp/jc_vista_dia_horario.log
fi
# Horarios · Fase 3 · Paso 7 — la vista Semana: los siete días de la agenda conjunta, desde la vista Día del paso 6.
if node scripts/smoke.mjs test-vista-semana-horario.jsx >/tmp/jc_vista_semana_horario.log 2>&1; then
  ok "Vista Semana de Horario (Horarios F3 · paso 7) — $(grep -c '✓' /tmp/jc_vista_semana_horario.log) comprobaciones"
else
  fallo "Falla la vista Semana de Horario (Horarios F3 · paso 7)"; grep '✗' /tmp/jc_vista_semana_horario.log
fi

# Horarios · Fase 3 · Paso 8 — las versiones manuales y recuperar una (copia automática antes, guardado protegido), con el
# escritor real del historial contra un doble de PostgREST; y la pantalla de versiones y el selector «Horario que editas».
if node --import ./scripts/resolver-vite.mjs scripts/test-versiones-horario.mjs >/tmp/jc_versiones_horario.log 2>&1; then
  ok "Versiones manuales y recuperar una versión (Horarios F3 · paso 8) — $(grep -c '✓' /tmp/jc_versiones_horario.log) comprobaciones"
else
  fallo "Fallan las versiones manuales de Horarios (Horarios F3 · paso 8)"; grep '✗' /tmp/jc_versiones_horario.log
fi
if node scripts/smoke.mjs test-versiones-horario-vista.jsx >/tmp/jc_versiones_horario_vista.log 2>&1; then
  ok "Pantalla de versiones y selector de horario (Horarios F3 · paso 8) — $(grep -c '✓' /tmp/jc_versiones_horario_vista.log) comprobaciones"
else
  fallo "Falla la pantalla de versiones o el selector de horario (Horarios F3 · paso 8)"; grep '✗' /tmp/jc_versiones_horario_vista.log
fi
# Horarios · Fase 3 · Paso 9 — la auditoría de cierre: lo corregido (una clase solo va a un día de su horario, Hoy conjunto,
# el destino del plan) y las protecciones leídas en el código.
if node scripts/smoke.mjs test-cierre-fase3-horarios.jsx >/tmp/jc_cierre_fase3.log 2>&1; then
  ok "Cierre de la Fase 3 de Horarios (paso 9) — $(grep -c '✓' /tmp/jc_cierre_fase3.log) comprobaciones"
else
  fallo "Falla el cierre de la Fase 3 de Horarios (paso 9)"; grep '✗' /tmp/jc_cierre_fase3.log
fi

# Horarios · Fase 3 · B-1 a B-4 (2026-11-30) — N-1 para CUALQUIER cambio del horario (no solo al activar): la regla, que
# todas las rutas de escritura la pasan y ninguna pantalla fuerza, y crear, pegar y duplicar desactivados.
if node --import ./scripts/resolver-vite.mjs scripts/test-n1-cambios-horario.mjs >/tmp/jc_n1_cambios.log 2>&1; then
  ok "N-1 en cualquier cambio del horario (Horarios F3 · B-1 a B-4) — $(grep -c '✓' /tmp/jc_n1_cambios.log) comprobaciones"
else
  fallo "Falla N-1 en cualquier cambio del horario (Horarios F3 · B-1 a B-4)"; grep '✗' /tmp/jc_n1_cambios.log
fi

# Horarios · Fase 3 · Deshacer con N-1 (2026-11-30) — Deshacer también pasa N-1: entero si se puede, a medias si solo una
# parte (y el paso se queda), nada si ninguna; reintento, internas, externas, agravadas y sin escrituras a medias.
if node --import ./scripts/resolver-vite.mjs scripts/test-deshacer-horario.mjs >/tmp/jc_deshacer_n1.log 2>&1; then
  ok "Deshacer con N-1, completo, parcial o nada (Horarios F3) — $(grep -c '✓' /tmp/jc_deshacer_n1.log) comprobaciones"
else
  fallo "Falla Deshacer con N-1 (Horarios F3)"; grep '✗' /tmp/jc_deshacer_n1.log
fi

# Horarios · Fase 3 · funciones finales (2026-11-30) — «Cambiar nombre y fechas» (con N-1 y sin fechas imposibles),
# «Eliminar» desde Mis horarios en los cinco estados, y renombrar y eliminar una versión tuya (escritor del historial).
if node --import ./scripts/resolver-vite.mjs scripts/test-funciones-finales-horarios.mjs >/tmp/jc_funciones_finales.log 2>&1; then
  ok "Cambiar nombre y fechas, Eliminar y renombrar o eliminar versiones (Horarios F3) — $(grep -c '✓' /tmp/jc_funciones_finales.log) comprobaciones"
else
  fallo "Fallan las funciones finales de Horarios F3"; grep '✗' /tmp/jc_funciones_finales.log
fi

# Horarios · Fase 4 · F4-1 (2026-12-04) — el motor del borrador del constructor manual: copia, pasos con las operaciones
# de siempre, deshacer y rehacer, solo ese horario, lo que cambia en palabras, componer sobre lo de ahora y confirmar con
# lo que bloquea (cambió mientras, horas imposibles y N-1 de la agenda entera). Puro: no escribe nada.
if node --import ./scripts/resolver-vite.mjs scripts/test-borrador-horario.mjs >/tmp/jc_borrador_horario.log 2>&1; then
  ok "Borrador del constructor manual (Horarios F4 · F4-1, F4-4, F4-5 y F4-6) — $(grep -c '✓' /tmp/jc_borrador_horario.log) comprobaciones"
else
  fallo "Falla el borrador del constructor manual (Horarios F4)"; grep '✗' /tmp/jc_borrador_horario.log
fi

# Horarios F5 · I-1 a I-3 · el motor puro de la importación (`docs/22`): horas, días, texto pegado y cajas de palabras a
# filas con sus dudas, y las filas al borrador con N-1 fila a fila (C-94: entran las válidas, se rechazan solo las que
# coinciden; nunca el archivo entero). Sin OCR ni pantalla todavía.
if node --import ./scripts/resolver-vite.mjs scripts/test-importacion-horario.mjs >/tmp/jc_importacion_horario.log 2>&1; then
  ok "Importación de horarios, motor, duplicados, coincidencias y escala (Horarios F5 · I-1 a I-4) — $(grep -c '✓' /tmp/jc_importacion_horario.log) comprobaciones"
else
  fallo "Falla el motor de la importación de horarios (Horarios F5)"; grep '✗' /tmp/jc_importacion_horario.log
fi

# Horarios · una pregunta por decisión en la revisión de una importación (C-101, `docs/22` §17): la optativa y el
# profesor de una asignatura se preguntan una vez y valen para todas sus sesiones; cada sesión sigue siendo su clase, y
# lo que es otra decisión (otras opciones, otro profesor, una fila corregida a mano) se pregunta aparte.
if node --import ./scripts/resolver-vite.mjs scripts/test-decisiones-importacion.mjs >/tmp/jc_decisiones_importacion.log 2>&1; then
  ok "Una pregunta por decisión en la importación (C-101) — $(grep -c '✓' /tmp/jc_decisiones_importacion.log) comprobaciones"
else
  fallo "Falla la pregunta compartida de la importación (C-101)"; grep '✗' /tmp/jc_decisiones_importacion.log
fi

# Horarios · asignaturas y profesores agrupados en la importación (C-102, `docs/22` §18): cada asignatura reúne sus
# sesiones (sin fusionarlas ni perder ninguna), su profesor se guarda con UNA confirmación, una contradicción es una sola
# incidencia, las variantes de acentos marcadas y las abreviaturas claras se agrupan, lo distinto no se junta, y solo se
# pregunta lo que el motor no puede decidir. Casos A–I del encargo.
if node --import ./scripts/resolver-vite.mjs scripts/test-asignaturas-importacion.mjs >/tmp/jc_asignaturas_importacion.log 2>&1; then
  ok "Asignaturas y profesores agrupados en la importación (C-102) — $(grep -c '✓' /tmp/jc_asignaturas_importacion.log) comprobaciones"
else
  fallo "Falla la agrupación de asignaturas y profesores de la importación (C-102)"; grep '✗' /tmp/jc_asignaturas_importacion.log
fi

# Horarios · Fase 6, el Asistente por reglas y la organización automática (`docs/23`, C-103): entiende órdenes en
# castellano (días, horas, duraciones), pregunta lo que falta sin rellenarlo, propone línea a línea, una coincidencia (con
# este u otro horario activo, N-1) se enseña y no se añade, todo entra al borrador en UN paso, reparte sesiones en huecos
# libres, y no usa IA generativa, red ni guardado.
if node --import ./scripts/resolver-vite.mjs scripts/test-asistente-horario.mjs >/tmp/jc_asistente_horario.log 2>&1; then
  ok "Asistente de Horarios y organización automática (Horarios F6) — $(grep -c '✓' /tmp/jc_asistente_horario.log) comprobaciones"
else
  fallo "Falla el Asistente de Horarios o la organización automática (F6)"; grep '✗' /tmp/jc_asistente_horario.log
fi

# Horarios · el entendimiento del Asistente (`docs/24`, C-104): dictado, varias órdenes en un mensaje, horas con contexto
# («las seis» = la lectura donde hay clases), nombres con faltas, tildes, abreviaturas y errores de voz (nunca mezcla dos
# asignaturas), selectores (hora, intervalo, posición, relación, excepción), contexto («esa», «no, el jueves», «también
# el viernes»), y un corpus con variantes medido: ni una ejecución incorrecta ni un falso positivo destructivo.
if node --import ./scripts/resolver-vite.mjs scripts/test-asistente-entendimiento.mjs >/tmp/jc_asistente_entendimiento.log 2>&1; then
  ok "Entendimiento del Asistente de Horarios, corpus y métricas (docs/24) — $(grep -c '✓' /tmp/jc_asistente_entendimiento.log) comprobaciones"
else
  fallo "Falla el entendimiento del Asistente de Horarios (docs/24)"; grep '✗\|·' /tmp/jc_asistente_entendimiento.log
fi

# Horarios · identidad y renombrado del Asistente (`docs/25`, C-105): una batería escrita ANTES del motor (el vídeo del
# iPhone, las frases del encargo, nombres parecidos y repetidos, contexto, seguridad e identidad en el borrador: mismo
# bloque, misma actividad, profesor y color), con las diez métricas del encargo. Los casos reservados se ejecutan aparte
# y se informan tal cual («las tres de Matemáticas», sin resolver en C-105, quedó resuelto en C-106: `docs/25` §8); no paran la verificación.
if node --import ./scripts/resolver-vite.mjs scripts/test-asistente-identidad.mjs >/tmp/jc_asistente_identidad.log 2>&1; then
  node --import ./scripts/resolver-vite.mjs scripts/test-asistente-identidad.mjs --reservados --sin-fallar >/tmp/jc_asistente_identidad_res.log 2>&1
  ok "Identidad y renombrado del Asistente de Horarios (docs/25) — $(grep -c '✓' /tmp/jc_asistente_identidad.log) comprobaciones; reservados: $(sed -n '/── 7/,/── Métricas/p' /tmp/jc_asistente_identidad_res.log | grep -c '✓')/$(sed -n '/── 7/,/── Métricas/p' /tmp/jc_asistente_identidad_res.log | grep -cE '✓|✗')"
else
  fallo "Falla la identidad o el renombrado del Asistente de Horarios (docs/25)"; grep '✗' /tmp/jc_asistente_identidad.log
fi

# Horarios · fiabilidad del Asistente (`docs/25` §8, C-106): juntar actividades sin perder datos (con las diferencias a
# la vista, «Unir» o «Que sigan aparte», Cancelar y Deshacer exactos), el nombre pendiente (de su borrador, se olvida al
# cancelar o con otra pregunta), cantidades («las tres de…»), aulas («2.3») y duraciones («media hora más»), e identidad.
# Los reservados se ejecutan aparte y se informan tal cual; no paran la verificación.
if node --import ./scripts/resolver-vite.mjs scripts/test-asistente-fiabilidad.mjs >/tmp/jc_asistente_fiabilidad.log 2>&1; then
  node --import ./scripts/resolver-vite.mjs scripts/test-asistente-fiabilidad.mjs --reservados --sin-fallar >/tmp/jc_asistente_fiabilidad_res.log 2>&1
  ok "Fiabilidad del Asistente de Horarios (docs/25 §8) — $(grep -c '✓' /tmp/jc_asistente_fiabilidad.log) comprobaciones; reservados: $(sed -n '/── 5\./,/── Por grupos/p' /tmp/jc_asistente_fiabilidad_res.log | grep -c '✓')/$(sed -n '/── 5\./,/── Por grupos/p' /tmp/jc_asistente_fiabilidad_res.log | grep -cE '✓|✗')"
else
  fallo "Falla la fiabilidad del Asistente de Horarios (docs/25 §8)"; grep '✗' /tmp/jc_asistente_fiabilidad.log
fi

# Horarios · comprensión del Asistente (`docs/26`, C-112): una capa determinista delante del motor de reglas (verbos por
# lema y marco, erratas en verbos y días, papeles: actividad, nombre nuevo, días, horas, duración, profesor, aula) que
# entiende la intención y no la frase concreta. La serie de desarrollo para la verificación; las reservadas y las dos
# ciegas se informan tal cual (miden la generalización a frases no usadas al construir) y no la paran.
if node --import ./scripts/resolver-vite.mjs scripts/test-asistente-comprension.mjs >/tmp/jc_asistente_comprension.log 2>&1; then
  RC_RES=$(node --import ./scripts/resolver-vite.mjs scripts/test-asistente-comprension.mjs --reservados --sin-fallar 2>&1 | grep -oE '[0-9]+/[0-9]+ formulaciones' | head -1)
  RC_C1=$(node --import ./scripts/resolver-vite.mjs scripts/test-asistente-comprension.mjs --ciegas --sin-fallar 2>&1 | grep -oE '[0-9]+/[0-9]+ formulaciones' | head -1)
  RC_C2=$(node --import ./scripts/resolver-vite.mjs scripts/test-asistente-comprension.mjs --ciegas2 --sin-fallar 2>&1 | grep -oE '[0-9]+/[0-9]+ formulaciones' | head -1)
  ok "Comprensión del Asistente de Horarios (docs/26) — $(grep -oE '[0-9]+/[0-9]+ formulaciones' /tmp/jc_asistente_comprension.log | head -1); reservadas: ${RC_RES}; ciegas: ${RC_C1}; ciegas 2: ${RC_C2}"
else
  fallo "Falla la comprensión del Asistente de Horarios (docs/26)"; grep '✗' /tmp/jc_asistente_comprension.log
fi

# Horarios F4-7 · exportación visual (D-H7): el plan del día y de la semana sale de la agenda de la pantalla, la regla
# de color de la pantalla (decisión B), no escribe nada, y el escritor de PDF (xref, A4, DCTDecode) sin dependencias.
if node --import ./scripts/resolver-vite.mjs scripts/test-exportacion-horario.mjs >/tmp/jc_exportacion_horario.log 2>&1; then
  ok "Exportación visual de Horarios, imagen y PDF (Horarios F4 · F4-7) — $(grep -c '✓' /tmp/jc_exportacion_horario.log) comprobaciones"
else
  fallo "Falla la exportación visual de Horarios (F4-7)"; grep '✗' /tmp/jc_exportacion_horario.log
fi

# Horarios · cuadrícula semanal del horario importado y su tema (C-98 y C-99, `docs/22` §14–§15): maqueta por límites reales,
# celdas fusionadas y
# proporcionales a su duración, texto entero sin «…», colores legibles en claro y oscuro, el tema guardado en el horario (con Deshacer, al
# importar y en la versión anterior) y la exportación de la semana con la misma cuadrícula.
if node --import ./scripts/resolver-vite.mjs scripts/test-cuadricula-horario.mjs >/tmp/jc_cuadricula_horario.log 2>&1; then
  ok "Cuadrícula semanal del horario, intervalos reales, celdas fusionadas y tema (C-98 y C-99) — $(grep -c '✓' /tmp/jc_cuadricula_horario.log) comprobaciones"
else
  fallo "Falla la cuadrícula semanal del horario (C-98 y C-99)"; grep '✗' /tmp/jc_cuadricula_horario.log
fi

# Horarios · optativas en la exportación de la semana (C-100, `docs/22` §16): cada optativa sin elegir una vez (por su
# actividad, no por el texto), sus clases todas en su día y hora, con temporadas, descansos, profesores y duraciones, y
# PNG y PDF del mismo plan.
if node --import ./scripts/resolver-vite.mjs scripts/test-optativas-exportacion.mjs >/tmp/jc_optativas_exportacion.log 2>&1; then
  ok "Optativas una vez en la exportación de la semana (C-100) — $(grep -c '✓' /tmp/jc_optativas_exportacion.log) comprobaciones"
else
  fallo "Falla la exportación de las optativas (C-100)"; grep '✗' /tmp/jc_optativas_exportacion.log
fi

# Horarios · diagnóstico de solo lectura de fechas (2026-11-30) — inicio y fin de cada horario (R-3: válidas, en blanco,
# imposibles, sin forma, nulas, de otro tipo, rango invertido) y P12 (R-1) con el detalle de qué hace la carga; sin
# falsos positivos y sin cambiar lo que recibe.
if node scripts/smoke.mjs test-diagnostico-fechas-horario.jsx >/tmp/jc_diag_fechas.log 2>&1; then
  ok "Diagnóstico de fechas de inicio, fin y excepciones (Horarios) — $(grep -c '✓' /tmp/jc_diag_fechas.log) comprobaciones"
else
  fallo "Falla el diagnóstico de fechas de Horarios"; grep '✗' /tmp/jc_diag_fechas.log
fi

# Entrega 3 · F4 — la hucha de Economía: objetivo, frecuencia y seguimiento.
if node --import ./scripts/resolver-vite.mjs scripts/test-hucha.mjs >/tmp/jc_hucha.log 2>&1; then
  ok "Hucha de Economía (E3 F4) — $(grep -c '✓' /tmp/jc_hucha.log) comprobaciones"
else
  fallo "Falla la hucha de Economía (E3 F4)"; grep '✗' /tmp/jc_hucha.log
fi

# Correcciones A1–A4 (auditoría de la fase 3): edad sin fecha, el 100 % de la hucha,
# la hucha solo suma y las escrituras fuera de orden (con el saveData real).
if node --import ./scripts/resolver-vite.mjs scripts/test-correcciones-a1-a4.mjs >/tmp/jc_a1a4.log 2>&1; then
  ok "Correcciones A1–A4 — $(grep -c '✓' /tmp/jc_a1a4.log) comprobaciones"
else
  fallo "Fallan las correcciones A1–A4"; grep '✗' /tmp/jc_a1a4.log
fi
if node --import ./scripts/resolver-vite.mjs scripts/test-a5-sincronizacion.mjs >/tmp/jc_a5.log 2>&1; then
  ok "A5 — guardados que no pierden el último cambio — $(grep -c '✓' /tmp/jc_a5.log) comprobaciones"
else
  fallo "Falla A5 (sincronización segura)"; grep '✗' /tmp/jc_a5.log
fi
# Horarios · el historial de versiones (docs/19 §18.9): saveData lo rechaza, lectura por prefijo y escritor condicional.
if node --import ./scripts/resolver-vite.mjs scripts/test-historial-versiones.mjs >/tmp/jc_hv.log 2>&1; then
  ok "Horarios · historial de versiones (rechazo en saveData, prefijo, escritor condicional) — $(grep -c '✓' /tmp/jc_hv.log) comprobaciones"
else
  fallo "Falla el historial de versiones de Horarios"; grep '✗' /tmp/jc_hv.log
fi
# …y contra un PostgREST LOCAL de verdad, solo si está configurado (HV_PGRST_URL…). Nunca contra producción.
if [ -n "${HV_PGRST_URL:-}" ]; then
  if node --import ./scripts/resolver-vite.mjs scripts/test-historial-versiones-postgrest.mjs >/tmp/jc_hvpg.log 2>&1; then
    ok "Horarios · historial de versiones contra PostgREST local — $(grep -c '✓' /tmp/jc_hvpg.log) comprobaciones"
  else
    fallo "Falla el historial de versiones contra PostgREST local"; grep '✗' /tmp/jc_hvpg.log
  fi
  # 🛡 Horarios A-bis — el transporte de la guardia del horario, contra el mismo PostgREST local.
  if node --import ./scripts/resolver-vite.mjs scripts/test-guardia-horario-postgrest.mjs >/tmp/jc_ghpg.log 2>&1; then
    ok "Horarios · guardia del horario contra PostgREST local — $(grep -c '✓' /tmp/jc_ghpg.log) comprobaciones"
  else
    fallo "Falla la guardia del horario contra PostgREST local"; grep '✗' /tmp/jc_ghpg.log
  fi
  # 🛡 Horarios E1 — el escritor protegido de horarioTop, contra el mismo PostgREST local (y la regla, si está).
  if node --import ./scripts/resolver-vite.mjs scripts/test-escritor-horario-postgrest.mjs >/tmp/jc_ehpg.log 2>&1; then
    ok "Horarios · escritor protegido de horarioTop contra PostgREST local — $(grep -c '✓' /tmp/jc_ehpg.log) comprobaciones"
  else
    fallo "Falla el escritor protegido de horarioTop contra PostgREST local"; grep '✗' /tmp/jc_ehpg.log
  fi
  # 🛡 Horarios E1-R · R1 — la operación protegida en el servidor (todo o nada, idempotencia I1–I10, tablas propias).
  if node scripts/test-protegido-postgrest.mjs >/tmp/jc_prpg.log 2>&1; then
    ok "Horarios · operación protegida (R1) contra PostgREST local — $(grep -c '✓' /tmp/jc_prpg.log) comprobaciones"
  else
    fallo "Falla la operación protegida (R1) contra PostgREST local"; grep '✗' /tmp/jc_prpg.log
  fi
  # 🛡 Horarios E1-R · R2 — el cliente de verdad (transporte, modelo y escritor) contra el servidor de R1: paridad de la
  # validación y de los cambios, dos aparatos, respuestas perdidas de verdad, varias claves, C1 y C2.
  if node --import ./scripts/resolver-vite.mjs scripts/test-escritor-operaciones-postgrest.mjs >/tmp/jc_r2pg.log 2>&1; then
    ok "Horarios · el cliente de la operación protegida (R2) contra PostgREST local — $(grep -c '✓' /tmp/jc_r2pg.log) comprobaciones"
  else
    fallo "Falla el cliente de la operación protegida (R2) contra PostgREST local"; grep '✗' /tmp/jc_r2pg.log
  fi
  # 🛡 E1-R · R3 — borrar una asignatura y deshacerlo contra el servidor de verdad: la atomicidad la demuestra Postgres.
  if node --import ./scripts/resolver-vite.mjs scripts/test-asignatura-protegida-postgrest.mjs >/tmp/jc_r3pg.log 2>&1; then
    ok "Horarios · borrar una asignatura y Deshacer (R3) contra PostgREST local — $(grep -c '✓' /tmp/jc_r3pg.log) comprobaciones"
  else
    fallo "Falla R3 contra PostgREST local"; grep '✗' /tmp/jc_r3pg.log
  fi
  if node --import ./scripts/resolver-vite.mjs scripts/test-cambios-apartados-postgrest.mjs >/tmp/jc_r4pg.log 2>&1; then
    ok "Horarios · Cambios apartados (R4) contra PostgREST local — $(grep -c '✓' /tmp/jc_r4pg.log) comprobaciones"
  else
    fallo "Falla R4 contra PostgREST local"; grep '✗' /tmp/jc_r4pg.log
  fi
  if node --import ./scripts/resolver-vite.mjs scripts/test-rescate-postgrest.mjs >/tmp/jc_r5pg.log 2>&1; then
    ok "Horarios · la red de rescate y las versiones antiguas (R5, P1 → P4) contra PostgREST local — $(grep -c '✓' /tmp/jc_r5pg.log) comprobaciones"
  else
    fallo "Falla R5 contra PostgREST local"; grep '✗' /tmp/jc_r5pg.log
  fi
  # 🛡 Bloque 1 (D1 b y D3, 2026-11-18) — la instalación conjunta (R1 + red + P4) en UNA transacción, en una base de
  # datos aparte con su propio PostgREST: fallos a mitad, reinstalar, antes y después de publicar, y la vuelta atrás.
  if node --import ./scripts/resolver-vite.mjs scripts/test-instalacion-horarios-postgrest.mjs >/tmp/jc_instpg.log 2>&1; then
    if grep -q '⏭ omitida' /tmp/jc_instpg.log; then
      printf '  \033[33m⏭\033[0m %s\n' "Horarios · instalación conjunta (bloque 1): omitida (sin HV_POSTGREST_BIN)"
    else
      ok "Horarios · la instalación conjunta y la publicación segura (bloque 1) contra Postgres local — $(grep -c '✓' /tmp/jc_instpg.log) comprobaciones"
    fi
  else
    fallo "Falla la instalación conjunta (bloque 1) contra Postgres local"; grep '✗' /tmp/jc_instpg.log
  fi
else
  printf '  \033[33m⏭\033[0m %s\n' "Horarios · historial, guardia, escritor de horarioTop, operación protegida, su cliente, R3, R4, R5 y la instalación conjunta contra PostgREST local: omitidas (sin HV_PGRST_URL)"
fi

# Entrega 3 · F3 — la iconografía del armario y la categoría de ropa interior.
if node scripts/smoke.mjs test-iconos-armario.jsx >/tmp/jc_icon.log 2>&1; then
  ok "Iconografía del armario (E3 F3) — $(grep -c '✓' /tmp/jc_icon.log) comprobaciones"
else
  fallo "Falla la iconografía del armario (E3 F3)"; grep '✗' /tmp/jc_icon.log
fi

# Entrega 3 · F2 — el bloque de mantenimiento de rachas en Hoy y el "+1".
if node --import ./scripts/resolver-vite.mjs scripts/test-rachas-hoy.mjs >/tmp/jc_rhoy.log 2>&1; then
  ok "Mantenimiento de rachas en Hoy (E3 F2) — $(grep -c '✓' /tmp/jc_rhoy.log) comprobaciones"
else
  fallo "Falla el mantenimiento de rachas (E3 F2)"; grep '✗' /tmp/jc_rhoy.log
fi

if node scripts/test-pulido-global.mjs >/tmp/jc_pulido.log 2>&1; then
  ok "Pulido global (E3 F1) — $(grep -c '✓' /tmp/jc_pulido.log) comprobaciones (safe area, acordeones, confirmaciones)"
else
  fallo "Falla el pulido global (safe area / acordeones / confirmaciones)"; grep '✗' /tmp/jc_pulido.log
fi

echo ""
if [ "$FALLOS" -eq 0 ]; then
  printf '\033[32m═══ TODO CORRECTO ═══\033[0m\n\n'; exit 0
else
  printf '\033[31m═══ %s COMPROBACIÓN(ES) FALLIDA(S) ═══\033[0m\n\n' "$FALLOS"; exit 1
fi
