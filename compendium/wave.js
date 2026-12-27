/* Light passing over a dark glossy surface, for #principles. No libraries. */
(() => {
    const canvas = document.getElementById("wave");
    const gl = canvas?.getContext("webgl", { alpha: false });
    if (!gl) return;

    /* ---- Settings ---- */
    const FPS = 30; // redraws per second
    const SPEED = 1.0; // how fast everything moves
    const STRENGTH = 0.3; // brightness
    const SPLIT = 0.045; // chromatic aberration
    const QUALITY = 1.0; // render scale: lower is lighter and softer

    const vertex = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

    const fragment = `
        precision highp float;
        uniform vec2 size;
        uniform float time;

        float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float noise(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                       mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }

        /* liquid surface, stretched along one direction so reflections flow */
        float height(vec2 p) {
            float t = time;
            p = mat2(0.91, -0.42, 0.42, 0.91) * p;
            p *= vec2(0.55, 1.5);
            p.y += (noise(p * 0.8 + vec2(t * 0.12, 0.0)) - 0.5) * 1.5;
            p.x += (noise(p * 0.7 + vec2(4.0, -t * 0.09)) - 0.5) * 1.2;
            return sin(p.y * 3.0 + p.x * 1.2 - t * 0.7) * 0.17
                 + sin(p.y * 5.3 - p.x * 2.1 + t * 0.45) * 0.045
                 + noise(p * 1.6 - vec2(t * 0.15, 0.0)) * 0.12;
        }

        /* what the mirror sees: a black studio with a few white light strips */
        float studio(vec3 r) {
            float a = r.y + r.x * 0.35;
            float b = r.y * 0.6 - r.x;
            float strip = exp(-pow((a - 0.55) * 22.0, 2.0))
                        + exp(-pow((a + 0.38) * 38.0, 2.0)) * 0.8
                        + exp(-pow((b - 0.72) * 30.0, 2.0)) * 0.7;
            float soft = smoothstep(0.15, 0.9, a) * 0.22;
            return strip + soft;
        }

        void main() {
            vec2 uv = gl_FragCoord.xy / size;
            vec2 p = vec2(uv.x * size.x / size.y * 0.8, uv.y * 1.2);

            float e = 0.008;
            float h = height(p);
            vec2 slope = vec2(height(p + vec2(e, 0.0)) - h,
                              height(p + vec2(0.0, e)) - h) / e;
            vec3 n = normalize(vec3(-slope * 0.75, 1.0));
            vec3 view = vec3(0.0, 0.0, -1.0);

            /* dispersion: each colour bends by a slightly different amount */
            vec3 chrome;
            chrome.r = studio(reflect(view, normalize(n * vec3(vec2(1.0 - ${SPLIT.toFixed(3)}), 1.0))));
            chrome.g = studio(reflect(view, n));
            chrome.b = studio(reflect(view, normalize(n * vec3(vec2(1.0 + ${SPLIT.toFixed(3)}), 1.0))));

            /* oil slick: the hue shifts with the angle and thickness of the film */
            float tilt = 1.0 - n.z;
            float film = tilt * 2.6 + h * 2.2 + time * 0.03;
            vec3 oil = 0.5 + 0.5 * cos(6.2832 * (film + vec3(0.0, 0.33, 0.67)));
            oil *= oil;
            oil = mix(oil, vec3(0.12, 0.2, 0.9), 0.25);

            /* a wandering wave of light; everything outside it stays black */
            float x = uv.x * 4.0;
            float centre = 0.5 + 0.24 * sin(x * 0.9 - time * 0.33)
                               + 0.12 * sin(x * 2.1 + time * 0.21)
                               + (noise(vec2(x - time * 0.2, time * 0.1)) - 0.5) * 0.3;
            float d = uv.y - centre;
            float band = exp(-d * d * 8.0);
            float sweep = 0.55 + 0.45 * sin(x * 1.1 - time * 0.5 + sin(time * 0.17) * 2.0);

            /* wide glassy sheen in oil colours, with near-white mirror lines on top */
            vec3 color = oil * smoothstep(0.02, 0.35, tilt) * (0.5 + chrome.g)
                       + chrome * vec3(1.15, 1.2, 1.4);
            color *= band * sweep * ${STRENGTH.toFixed(3)};
            color = 1.0 - exp(-color * 1.5); // soft limit: highlights go white, not flat
            gl_FragColor = vec4(color, 1.0);
        }
    `;

    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.error(gl.getShaderInfoLog(shader));
            return;
        }
        gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);

    const size = gl.getUniformLocation(program, "size");
    const time = gl.getUniformLocation(program, "time");
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = Math.random() * 100; // a different moment on every visit
    let frame = 0,
        last = -Infinity;

    function draw(ms) {
        frame = calm ? 0 : requestAnimationFrame(draw);
        if (ms - last < 1000 / FPS - 2) return; // skip frames we don't need
        last = ms;

        const w = Math.max(1, Math.round(canvas.clientWidth * QUALITY));
        const h = Math.max(1, Math.round(canvas.clientHeight * QUALITY));
        if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
            gl.viewport(0, 0, w, h);
        }
        gl.uniform2f(size, w, h);
        const t = start + (calm ? 0 : (ms / 1000) * SPEED);
        gl.uniform1f(time, t);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // only animate while the section is on screen
    new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(frame);
        last = -Infinity;
        if (entry.isIntersecting) frame = requestAnimationFrame(draw);
    }).observe(canvas);
})();