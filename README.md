# Obsidiana Arcana

RPG de acción 3D en navegador, desarrollado con **Three.js + Vite + JavaScript modular**.

## Objetivo inmediato

Construir una primera región jugable (vertical slice) antes de ampliar el mundo: exploración en tercera persona, terreno, vegetación, ruinas, criaturas, combate con hechizos, interfaz y controles de teclado/ratón.

## Estado del proyecto

- [x] Repositorio inicializado.
- [x] Arquitectura modular base.
- [ ] Primera región: Bosque de las Ruinas.
- [ ] Modelos 3D y animaciones esqueléticas de calidad.
- [ ] Audio, misiones y guardado.
- [ ] Optimización para móviles.

## Requisitos

- Node.js 20 o superior.
- Navegador moderno con WebGL 2.
- Conexión a Internet para instalar dependencias.

## Ejecutar en desarrollo

```bash
npm install
npm run dev
```

Abrir la URL local que indique Vite.

## Controles previstos

| Acción | Control |
|---|---|
| Moverse | WASD |
| Cámara | Ratón |
| Correr | Shift |
| Esquivar | Espacio |
| Hechizos | 1–6 |
| Bloquear/liberar ratón | Clic en el escenario / Esc |

## Estructura

- `src/core`: inicialización, escena, cámara y ciclo de renderizado.
- `src/world`: terreno, región, vegetación y estructuras.
- `src/player`: personaje y movimiento.
- `src/combat`: hechizos, proyectiles y enemigos.
- `src/ui`: HUD y controles.
- `public/assets`: modelos, texturas, audio y recursos externos.

## Nota visual

La primera versión usa geometría procedural como bloque de construcción. No representa todavía el acabado de Genshin Impact. Para llegar a ese nivel se necesitan modelos artísticos, texturas PBR, rigging, animaciones, iluminación y optimización; esos recursos se integrarán progresivamente.

## Licencias de recursos

No incorporar modelos, música, texturas ni personajes de terceros sin verificar sus licencias y atribuciones.