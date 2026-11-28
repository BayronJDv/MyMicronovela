# Micro-novela

Front-end (React + Vite) para **crear y jugar una novela visual** con mapa narrativo editable.
La historia se guarda en **Supabase** (una fila JSONB) y los recursos (fondos, sprites, sonidos) en **Supabase Storage**, así que no hay que subir ni bajar archivos a mano.

- **Jugar** es público: cualquiera abre la novela y avanza por sus diálogos.
- **Editar** requiere iniciar sesión: desde el mapa narrativo se editan escenas, diálogos, fondos, sprites, sonidos, animaciones, botones y destinos, y se eligen el nodo inicial y los finales.

## Stack

- React 19 + Vite
- `@xyflow/react` para el grafo narrativo
- `@supabase/supabase-js` para datos, sesión y almacenamiento
- Supabase Auth (email + contraseña) y RLS

## Puesta en marcha

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. Abre el **SQL Editor** y ejecuta `supabase/schema.sql` (crea la tabla `stories`, las políticas RLS y el bucket `story-assets`).
3. Crea el usuario editor en **Authentication → Users** (correo y contraseña).
4. Copia `.env.example` a `.env.local` y completa los valores:

   ```
   VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
   VITE_SUPABASE_ANON_KEY=TU_CLAVE_ANON_O_PUBLISHABLE
   ```

   Nunca uses la clave `service_role` en el front: la protección la dan las políticas RLS.
5. Instala y arranca:

   ```bash
   pnpm install
   pnpm dev
   ```

Al abrir la app por primera vez se usa la historia de ejemplo (`src/story/demo-story.json`). En cuanto inicias sesión y editas, el autosave crea la fila `main` en Supabase.

## Modelo de datos

`stories.data` guarda la historia completa:

```json
{
  "version": 2,
  "title": "El nombre del árbol",
  "startNode": "inicio",
  "endNodes": ["final-bosque", "final-cueva"],
  "positions": { "inicio": { "x": 0, "y": 0 } },
  "ui": {
    "labels": {
      "continue": "Continuar ▸",
      "showChoices": "Ver opciones",
      "back": "Volver",
      "restart": "Reiniciar historia",
      "end": "FIN",
      "sceneEnd": "Fin de la escena",
      "narrator": "Narrador",
      "notes": "Diario de Luna",
      "showNotes": "Ver apuntes",
      "hideNotes": "Ocultar apuntes",
      "noNotes": "Todavía no has anotado nada.",
      "confirmTitle": "Confirmar decisión",
      "confirmAccept": "Sí, continuar",
      "confirmCancel": "Cancelar",
      "important": "Decisión importante"
    },
    "showSceneTitle": true,
    "showSpeaker": true,
    "notesOpenByDefault": true,
    "choicesLayout": "evenly",
    "confirmDefault": "¿Seguro que quieres tomar esta decisión?"
  },
  "variables": [{ "name": "ira", "initial": 0 }],
  "scenes": [
    {
      "id": "inicio",
      "title": "La orilla",
      "narrative": [{ "speaker": null, "text": "Carlos te espera en la orilla del río." }],
      "visual": [
        {
          "background": "/story/backgrounds/bosque.svg",
          "sprites": [{ "src": "/story/sprites/luna.svg", "position": "left" }],
          "sound": null,
          "animation": "fade-in"
        }
      ],
      "choices": [
        {
          "id": "inicio-golpear",
          "label": "Golpear a Carlos y seguir solo",
          "target": "encrucijada",
          "important": true,
          "confirm": "Golpear a Carlos no se hace dos veces. ¿Seguro?",
          "notes": ["Golpeaste a Carlos; quizá la próxima vez no sea tan amable contigo."],
          "effects": [{ "variable": "ira", "op": "add", "value": 1 }],
          "outcomes": []
        }
      ]
    }
  ]
}
```

- `narrative[i]` y `visual[i]` van emparejados: cada diálogo tiene su fondo, sprites, sonido y animación.
- `speaker: null` significa narrador.
- Animaciones disponibles: `zoom-in`, `zoom-out`, `shake`, `fade-in`, `slide-in`.
- Cada sprite indica su posición en pantalla: `left`, `center` o `right`.

### Interfaz configurable

Todo el texto de la interfaz del juego sale de `ui.labels`, y con `ui.showSceneTitle`, `ui.showSpeaker` y `ui.notesOpenByDefault` se controla qué se muestra. `ui.choicesLayout` reparte los botones de decisión (`evenly`, `between`, `center`). Se edita todo desde la pestaña **“Historia”** del editor.

### Variables, efectos y finales calculados

- `variables` define variables numéricas (un flag es una variable que vale 1).
- Cada botón puede aplicar `effects`: `{ variable, op: "add" | "set", value }`.
- Cada botón puede tener `outcomes`: una lista **ordenada** de `{ condition, target }`. Al pulsar el botón se aplican primero los efectos y después se evalúan los resultados con las variables ya actualizadas; gana el primero que cumple y, si ninguno cumple, se usa el `target` del botón.
- Las condiciones son `{ mode: "all" | "any", rules: [{ variable, op, value }] }` con operadores `== != >= > <= <`.

Así el final se calcula al pulsar la última decisión, evaluando la decisión tomada y las variables del momento.

### Apuntes

Los apuntes se escriben **en cada decisión**: si un botón tiene `notes`, al tomarlo esos textos se añaden al panel de la izquierda. No dependen de variables ni de condiciones. El jugador puede mostrar u ocultar el panel; esa preferencia se guarda en `localStorage`.

### Persistencia en el navegador

- `micronovela:progress` → variables y apuntes desbloqueados.
- `micronovela:notes-visible` → visibilidad del panel de apuntes.

Al recargar la página se conservan las variables y los apuntes, pero la escena vuelve al inicio. “Reiniciar historia” borra el progreso, y “Volver” deshace la decisión (sus efectos y sus apuntes).

## Estructura

```
src/
  App.jsx                 cabecera sticky, cambio de modo (Jugar / Editar)
  lib/supabase.js         cliente de Supabase
  story/
    schema.js             normalizar, validar, grafo y auto-layout
    state.js              condiciones, efectos, final por resultados, localStorage
    remote.js             cargar/guardar la historia y subir recursos
    io.js                 exportar copia JSON
    useStory.js           estado + autosave
    useProgress.js        variables y apuntes del jugador
    useAuth.js            sesión de Supabase
    demo-story.json       historia de ejemplo
  components/
    Player.jsx            reproductor de la novela
    Editor.jsx            mapa narrativo (React Flow)
    SceneNode.jsx         nodo del mapa
    ScenePanel.jsx        formulario de edición de una escena
    StoryPanel.jsx        título, interfaz y variables
    ChoiceEditor.jsx      botón: texto, destino, importante, apuntes, efectos y resultados
    ConditionEditor.jsx   reglas de una condición
    EffectEditor.jsx      efectos sobre variables
    NotesPanel.jsx        panel de apuntes
    ConfirmDialog.jsx     confirmación de decisiones importantes
    AssetField.jsx        campo de recurso (subir o pegar ruta)
    Auth.jsx              inicio de sesión
public/story/             recursos locales de la demo
supabase/schema.sql       tabla, RLS y bucket
```

## Comandos

```bash
pnpm dev      # servidor de desarrollo
pnpm build    # build de producción
pnpm preview  # sirve el build
pnpm lint     # oxlint
```

## Notas

- El autosave guarda ~800 ms después de cada cambio; el estado se muestra en la cabecera. “Recargar de Supabase” descarta los cambios en memoria.
- “Exportar JSON” descarga una copia local de la historia; no es necesario para persistir.
- Quitar un recurso del formulario solo borra la referencia: el archivo sigue en el bucket.
- La última escritura gana: está pensado para un único editor.
