# Guía de Town of San Jaime (Beta 1 LAN)

Esta es la guía pensada para personas (jugadores, testers o equipo de arte) sobre todo lo que ya está funcionando en **Town of San Jaime**, cómo levantarlo en tu casa con compus y celulares en el mismo Wi-Fi, y cómo probar cada rol sin vueltas.

---

## ¿Qué es lo que ya está armado?

Ya tenés una **Beta 1 100% jugable en red local (LAN)** para hasta **15 jugadores** desde PC o celular:
- **Mapa jugable de San Jaime** armado con placeholders de prueba (Plaza Central, Iglesia, Municipio, Comisaría, Bar, Cementerio con el altar, Cancha de Rugby y 3 casas con interiores y techos que se vuelven transparentes cuando entrás).
- **Ciclo completo de partida:** Sala de espera -> Anochecer -> Noche (exploración a oscuras con linterna/visión y habilidades) -> Amanecer (corte a negro y todos caminando al círculo de la Plaza) -> Reunión de Día (chat, poderes diurnos y votación) -> Fin de partida.
- **Los 11 roles jugables** con sus mecánicas exactas, efectos visuales (placeholder) y sonidos sintetizados (incluyendo el silbido del Pombero al anochecer y la campana del amanecer).
- **Modo móvil listo:** joystick táctil en pantalla, botones grandes pensados para el pulgar, soporte seguro para mantener la pantalla encendida (Wake Lock) y pantalla completa, y `manifest.json` para instalarlo como app en el celu.
- **Bots inteligentes** que patrullan, hacen recados, usan poderes y se cazan/matan entre sí.
- **Modo Espectador + Chat de Fantasmas** cuando te matan.
- **Entorno de Pruebas (Sandbox)** en 1 clic para testear cualquiera de los 11 roles vos solo, sin tener que abrir 11 pestañas.

---

## Cómo correr el juego en tu red local (PC + Celulares)

Abrí una terminal (PowerShell) en la carpeta `Town of San Jaime` y corré:

```powershell
npm run lan
```

Eso compila el juego y levanta el servidor local. En la consola te va a mostrar algo parecido a esto:

```text
Local:   http://localhost:3000
Red LAN: http://192.168.x.x:3000
```

- **En tu PC (Anfitrión):** abrí `http://localhost:3000`, poné tu nombre y tocá **Crear sala LAN**. Te va a dar un código de 4 letras (ej. `A7K2`).
- **En los celulares de tus amigos (en el mismo Wi-Fi):** abran el navegador del celu, entren a la dirección `http://192.168.x.x:3000` que apareció en tu consola, pongan su nombre y el código de 4 letras.

> **Controles:**
> - **En PC:** `WASD` o flechas para caminar, mouse para botones y chat, `Escape` para cerrar ventanas.
> - **En celular:** joystick táctil abajo a la izquierda y botones de habilidad abajo a la derecha.

---

## Cómo usar el Entorno de Pruebas (para testear los 11 roles solo)

Si querés probar mecánicas o revisar bugs sin juntar amigos:

1. En la pantalla inicial tocá **"Abrir entorno de pruebas"** (también está adentro de la sala de espera).
2. Arranca al toque de noche con los **11 roles** en juego (vos + 10 bots) y aparece arriba a la derecha el botón **"Panel de Pruebas"**.
3. Desde ese panel podés, en tiempo real:
   - **Cambiar tu rol** al instante por cualquiera de los 11 roles.
   - **Teletransportarte** directo a la Iglesia, la Comisaría, el Altar del Cementerio, la Plaza, el Bar, etc.
   - **Traer cualquier bot frente a vos** (ideal para probar la Curandera, el zarpazo del Lobizón, el rastreo del Baqueano o la puñalada de Primo Juan).
   - **Activar/desactivar Luna Llena**, reiniciar cooldowns, **sacar la niebla** para ver todo el pueblo y mirar a los bots pelearse, o dejarlos **quietos / activos**.
   - **Recibir un zarpazo** de prueba (para ver si te salvan los yuyos o la inmunidad de Primo Juan) o **Morir / Revivir** para probar el **Modo Espectador**.

---

## ¿Qué pasa cuando te matan? (Modo Espectador)

Si morís durante la partida no te quedás mirando la nada:
- **Seguir jugador:** abajo te aparece una barra con botones **Anterior** y **Siguiente** para ir saltando entre los vecinos vivos (con su visión y techos incluidos). Si a quien mirabas lo matan o lo encarcelan, salta solo al siguiente vivo.
- **Cámara libre:** podés cambiar a modo fantasma y volar libremente por todo San Jaime atravesando paredes con `WASD` o el joystick.
- **Chat de Fantasmas:** podés hablar con otros jugadores muertos tanto de noche como durante la votación del día, sin que los vivos puedan leer nada.

---

## Resumen rápido de los 11 roles

### Oscuridad (Lobizones)
De noche caminan disfrazados de aldeanos y tienen más visión. Cada vez que meten un zarpazo se transforman en su forma real durante **8 segundos** y dejan huellas. Para matar a alguien necesitan acumular golpes coordinados entre la manada (`mitad redondeada para arriba` de los lobizones vivos). Tienen **Chat de Manada** privado.
- **Lobizón:** golpe cuerpo a cuerpo normal (1 golpe).
- **Lobizón Alfa:** su golpe vale **doble (2 golpes)**. Además, en noches de **Luna Llena** (Noche 3, 6, 9...) desbloquea un botón extra para matar solo de 1 golpe.
- **El Pombero:** de día elige a alguien para **silbarle**. El silbido suena recién al anochecer (así no puede avisar por chat) y hace que esa noche el Baqueano vea su aura como `MALA`. Si queda como último Lobizón vivo, pierde este poder.

### Pueblo
Cada noche reciben 1 **recado nocturno** (tenés una brújula en pantalla que te guía al punto dorado). Si el Pueblo no llega al cupo de recados, la noche siguiente es más oscura y más larga.
- **Pueblerino:** hace recados y vota en la Plaza.
- **Comisario:** único que puede entrar a la **Comisaría**. Encarcela a un sospechoso (lo saca del mapa y le abre un chat privado de interrogatorio) y puede **ejecutarlo** 1 vez por partida.
- **Curandera:** de noche se acerca a un vecino y le aplica yuyos. Si un Lobizón lo ataca esa noche, el vecino se salva con un aura brillante y el Lobizón pierde el ataque.
- **Baqueano:** si mantiene a alguien dentro de su círculo de visión durante **5 segundos acumulados**, descubre su aura (`BUENA`, `MALA` o `DESCONOCIDA`).
- **Intendente:** durante el día puede revelar su cargo públicamente; desde ahí su voto vale **x2**.
- **El Cura:**
  - *De día (1 vez por partida):* arroja **agua bendita** a alguien. Si es de Oscuridad, muere al instante; si era inocente, muere el Cura.
  - *De noche:* reza por 1 persona (o **2 personas** si está adentro de la **Iglesia**) para desconvertir a víctimas del Líder Umbanda.

### Independientes
- **Primo Juan:** inmune a los ataques de los Lobizones. Caza solo de noche y liquida de 1 puñalada cuerpo a cuerpo. Gana quedando último en pie.
- **Líder Umbanda:** va al altar del **Cementerio** (tiene brújula en pantalla), elige una víctima y mantiene apretado el botón **10 segundos acumulados** para convertirla a su secta. Si suelta o se escapa, **el progreso no vuelve a 0** esa noche. El convertido no sabe quién es el líder, y si el Líder muere, **mueren todos sus convertidos**.

---

## ¿Cómo se conecta con el arte de PC 2?

No hace falta tocar ni una línea de código: cuando la PC 2 termine los sprites en Aseprite (`.png` + `.json`) y el mapa de Tiled (`san_jaime.json` + `tileset_san_jaime.png`) y los ponga en `/public/assets`, el juego los detecta y los carga automáticamente reemplazando los cuadraditos de prueba.

---

## Si algo falla o querés verificar que todo anda bien

- **Correr los tests automáticos de los 11 roles y bots:**
  ```powershell
  npm run test:sim
  ```
- **No conecta desde el celular:** revisá que la PC y el celular estén en la misma red Wi-Fi y que el Firewall de Windows permita tráfico entrante en el puerto `3000` (red privada).
- **No se escucha el silbido del Pombero o los sonidos:** tocá cualquier botón primero (los navegadores bloquean el audio hasta el primer clic/toque) y verificá que arriba no diga `Sonido OFF`.
