// O que dá o visual "HD-2D": animais em pixel art dentro de um cenário 3D detalhado, e uma lente de miniatura.
// 1) criarSprite desenha o animal em poucos pontos, com contorno, e o põe no cenário como uma figura plana.
// 2) criarLente soma brilho, desfoque de perto e de longe, cores vivas e bordas escurecidas.

import {
    Color, DepthTexture, DirectionalLight, DoubleSide, HalfFloatType, HemisphereLight, LinearFilter, LinearMipmapLinearFilter, Mesh,
    MeshBasicMaterial, NearestFilter, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderTarget,
} from '../bibliotecas/three/three.module.js';

const PONTOS = 120;                      // lado do sprite, em pontos
const LADO = 3.7;                        // lado do sprite, em metros
const ALTURA_DO_CENTRO = 1.5;
const VISTA = 6;                         // de quão longe a câmera do sprite olha
const VAO = [1.7, 2.5];                  // raio do vão nas plantas que tapam o cervo, em metros
const QUADROS = 14;                      // desenhos por segundo, como numa animação feita à mão

const passar = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

// O traço comum a tudo que é pixel art: tons em degraus, como numa paleta pequena, e contorno por fora e por dentro.
// Espera os uniforms imagem, fundura e luz (que multiplica as cores), e o varying vUv. salto: metros de fundura que já pedem contorno por dentro.
const tracoDePixel = ({ largura, altura, alcance, salto, contorno, dentro }) => `
    uniform vec3 luz; uniform sampler2D imagem; uniform sampler2D fundura; varying vec2 vUv;
    const vec2 p = vec2(1.0 / ${largura}.0, 1.0 / ${altura}.0);
    vec4 ler(vec2 d) { return texture2D(imagem, vUv + d * p); }
    float longe(vec2 d) { return texture2D(fundura, vUv + d * p).r * ${alcance.toFixed(1)}; }
    void main() {
        vec4 c = ler(vec2(0.0));
        vec4 vizinho = max(max(ler(vec2(1.0, 0.0)), ler(vec2(-1.0, 0.0))), max(ler(vec2(0.0, 1.0)), ler(vec2(0.0, -1.0))));
        if (c.a < 0.5 && vizinho.a < 0.5) discard;
        vec3 tinta;
        if (c.a < 0.5) {
            tinta = vizinho.rgb * ${contorno} + vec3(0.006, 0.003, 0.006);
        } else {
            vec3 s = pow(clamp(c.rgb, 0.0, 1.0), vec3(1.0 / 2.2));
            float luz = max(max(s.r, s.g), max(s.b, 0.001));
            s *= (floor(luz * 8.0 + 0.5) / 8.0) / luz;
            tinta = pow(s, vec3(2.2));
            // Contorno por dentro: perna na frente da barriga, cabeça na frente do corpo.
            float d = longe(vec2(0.0));
            float degrau = max(max(d - longe(vec2(1.0, 0.0)), d - longe(vec2(-1.0, 0.0))), max(d - longe(vec2(0.0, 1.0)), d - longe(vec2(0.0, -1.0))));
            if (degrau > ${salto.toFixed(2)}) tinta *= ${dentro.toFixed(2)};
        }
        gl_FragColor = vec4(tinta * luz, 1.0);
    }`;

const luzesDoEstudio = () => {
    const sol = new DirectionalLight(0xfff0d8, 1.9);
    sol.position.set(-0.7, 1, 0.45);
    return [new HemisphereLight(0xf2f8ff, 0xa08a78, 1.7), sol];
};

// luz: a cor que o multiplica, e que muda ao longo do dia.
export function criarSprite(modelo, luz) {
    const alvo = new WebGLRenderTarget(PONTOS, PONTOS, {
        type: HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter, depthTexture: new DepthTexture(PONTOS, PONTOS),
    });
    const estudio = new Scene();
    estudio.add(...luzesDoEstudio());
    const camera = new OrthographicCamera(-LADO / 2, LADO / 2, LADO / 2, -LADO / 2, 0.1, VISTA * 2);

    const figura = new Mesh(new PlaneGeometry(LADO, LADO), new ShaderMaterial({
        uniforms: {
            imagem: { value: alvo.texture },
            fundura: { value: alvo.depthTexture },
            luz: { value: luz },
        },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: tracoDePixel({
            largura: PONTOS, altura: PONTOS, alcance: VISTA * 2, salto: 0.2, contorno: 'vec3(0.05, 0.035, 0.05)', dentro: 0.22,
        }),
    }));

    // Na cena, o modelo 3D fica invisível e só faz a sombra: assim ela tem o formato e o movimento certos.
    // Olhos, orelhas e outros detalhes não mudam a sombra: fora do sprite, ficam de lado.
    const [materiais, detalhes] = [new Set(), []];
    modelo.grupo.traverse(objeto => {
        if (!objeto.isMesh) return;
        if (objeto.isSkinnedMesh || objeto.parent.name === 'chifre') {
            objeto.castShadow = true;
            materiais.add(objeto.material);
        } else detalhes.push(objeto);
    });
    const pintar = visivel => {
        for (const material of materiais) material.colorWrite = material.depthWrite = visivel;
        for (const detalhe of detalhes) detalhe.visible = visivel;
    };

    let quadro = -1;
    const direcao = new Vector3();

    // lugar: onde os pés estão. rumo: para que lado o animal olha. altura: do pulo.
    function atualizar(renderizador, cena, cameraDaCena, { lugar, rumo, inclinacao = 0, altura, tempo }, posar) {
        const centro = new Vector3(lugar.x, lugar.y + altura + ALTURA_DO_CENTRO, lugar.z);
        direcao.subVectors(cameraDaCena.position, centro).normalize();
        figura.position.copy(centro).addScaledVector(direcao, 0.9);        // à frente do chão, para não afundar
        figura.scale.setScalar(1 - 0.9 / cameraDaCena.position.distanceTo(centro));
        figura.quaternion.copy(cameraDaCena.quaternion);

        const atual = Math.floor(tempo * QUADROS);
        if (atual !== quadro) {
            quadro = atual;
            posar(atual / QUADROS);
            modelo.grupo.rotation.set(inclinacao, rumo, 0, 'YXZ');
            fotografar(renderizador);
            cena.add(modelo.grupo);
        }
        modelo.grupo.position.set(lugar.x, lugar.y + altura, lugar.z);
    }

    function fotografar(renderizador) {
        estudio.add(modelo.grupo);
        modelo.grupo.position.set(0, 0, 0);
        pintar(true);
        camera.position.set(0, ALTURA_DO_CENTRO, 0).addScaledVector(direcao, VISTA);
        camera.lookAt(0, ALTURA_DO_CENTRO, 0);
        renderizador.setRenderTarget(alvo);
        renderizador.setClearColor(0x000000, 0);
        renderizador.clear();
        renderizador.render(estudio, camera);
        renderizador.setRenderTarget(null);
        pintar(false);
    }

    function mostrar(visivel) {
        figura.visible = visivel;
        modelo.grupo.visible = visivel;
        if (!visivel) quadro = -1;       // quando voltar, já aparece na pose certa
    }

    return { figura, atualizar, mostrar };
}

// Coisa parada (árvore, pedra, moita) em pixel art, com os pontos do mesmo tamanho dos do cervo.
// É desenhada uma vez só; devolve a textura. largura e altura em metros; base: metros abaixo do chão.
export function fotografarEmPixel(renderizador, modelo, { largura, altura, base = 0.2, salto = 0.5, contorno = 'vec3(0.05, 0.035, 0.05)', dentro = 0.4 }) {
    const [LONGE, INCLINACAO] = [40, 0.14];
    const pontos = [largura, altura].map(lado => Math.round(lado * PONTOS / LADO));
    const crua = new WebGLRenderTarget(...pontos, {
        type: HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter, depthTexture: new DepthTexture(...pontos),
    });
    // De longe a média dos pontos evita que a figura cintile; de perto, os pontos ficam quadrados.
    const pronta = new WebGLRenderTarget(...pontos, {
        type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: NearestFilter, depthBuffer: false,
    });
    const estudio = new Scene();
    estudio.add(...luzesDoEstudio(), modelo);
    const camera = new OrthographicCamera(-largura / 2, largura / 2, altura / 2, -altura / 2, 0.1, LONGE * 2);
    const meio = altura / 2 - base;
    camera.position.set(0, meio + Math.sin(INCLINACAO) * LONGE, Math.cos(INCLINACAO) * LONGE);
    camera.lookAt(0, meio, 0);

    const tela = new Scene();
    const folha = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
        uniforms: { imagem: { value: crua.texture }, fundura: { value: crua.depthTexture }, luz: { value: new Color(1, 1, 1) } },
        vertexShader: passar, depthTest: false, depthWrite: false,
        fragmentShader: tracoDePixel({ largura: pontos[0], altura: pontos[1], alcance: LONGE * 2, salto, contorno, dentro }),
    }));
    folha.frustumCulled = false;
    tela.add(folha);

    renderizador.setClearColor(0x000000, 0);
    for (const [alvo, cena, olho] of [[crua, estudio, camera], [pronta, tela, new OrthographicCamera()]]) {
        renderizador.setRenderTarget(alvo);
        renderizador.clear();
        renderizador.render(cena, olho);
    }
    renderizador.setRenderTarget(null);
    crua.dispose();
    folha.geometry.dispose();
    folha.material.dispose();
    return pronta.texture;
}

// Material de figura plana, em pé. Ela gira para a câmera, a não ser que fique presa. Escala x negativa: figura espelhada.
// abrePara: uniforme com um ponto, visto da câmera. O que tapa esse ponto ganha um vão, de beira granulada.
export function materialDeFigura(map, { presa = false, abrePara = null } = {}) {
    const material = new MeshBasicMaterial({ map, alphaTest: 0.4, side: DoubleSide });
    if (presa) return material;
    material.onBeforeCompile = shader => {
        shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
            #ifdef USE_INSTANCING
                mat4 peca = modelMatrix * instanceMatrix;
            #else
                mat4 peca = modelMatrix;
            #endif
            vec3 direita = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
            vec4 lugar = vec4(peca[3].xyz + direita * position.x * peca[0].x + vec3(0.0, position.y * peca[1].y, 0.0), 1.0);
            vec4 mvPosition = viewMatrix * lugar;
            gl_Position = projectionMatrix * mvPosition;${abrePara ? 'vVisto = mvPosition.xyz;' : ''}`);
        if (!abrePara) return;
        shader.uniforms.abrePara = abrePara;
        shader.vertexShader = `varying vec3 vVisto;\n${shader.vertexShader}`;
        shader.fragmentShader = `uniform vec3 abrePara; varying vec3 vVisto;\n${shader.fragmentShader}`
            .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
                float noCaminho = dot(vVisto, abrePara) / dot(abrePara, abrePara);       // 0 na câmera, 1 no ponto
                if (noCaminho > 0.0 && noCaminho < 0.95) {
                    float grao = fract(sin(dot(floor(vMapUv * 90.0), vec2(12.9898, 78.233))) * 43758.5453);
                    if (length(vVisto / noCaminho - abrePara) < mix(${VAO[0].toFixed(1)}, ${VAO[1].toFixed(1)}, grao)) discard;
                }`);
    };
    // O Three.js só compara o texto de onBeforeCompile, igual nos dois casos: sem isto, um usaria o programa do outro.
    material.customProgramCacheKey = () => abrePara ? 'figura que abre' : 'figura';
    return material;
}

// A folha em que a foto aparece, com o chão em y = 0.
export const folhaDaFigura = ({ largura, altura, base = 0.2 }) => new PlaneGeometry(largura, altura).translate(0, altura / 2 - base, 0);

// As figuras planas não têm volume: um modelo simples, que não aparece, faz a sombra no lugar delas.
export const materialDeSombra = () => new MeshBasicMaterial({ colorWrite: false, depthWrite: false });

// fundoMacio: o quanto o que está longe perde o foco (0 a 1).
export function criarLente(renderizador, fundoMacio = 0.5) {
    const alvo = (filtro = LinearFilter, extras = {}) =>
        new WebGLRenderTarget(1, 1, { type: HalfFloatType, minFilter: filtro, magFilter: filtro, depthBuffer: false, ...extras });
    const cheia = alvo(LinearFilter, { depthBuffer: true, depthTexture: new DepthTexture(1, 1) });
    const [meiaA, meiaB, brilhoA, brilhoB, largoA, largoB] = Array.from({ length: 6 }, () => alvo());

    const tela = new Scene();
    const folha = new Mesh(new PlaneGeometry(2, 2));
    folha.frustumCulled = false;
    tela.add(folha);
    const reta = new OrthographicCamera();
    const passo = (uniforms, fragmentShader) => new ShaderMaterial({
        uniforms, fragmentShader, vertexShader: passar, depthTest: false, depthWrite: false,
    });

    const borrar = passo({ imagem: { value: null }, salto: { value: new Vector2() }, corte: { value: 0 } }, `
        uniform sampler2D imagem; uniform vec2 salto; uniform float corte; varying vec2 vUv;
        vec3 ler(float d) {
            vec3 c = min(texture2D(imagem, vUv + salto * d).rgb, vec3(6.0));
            float luz = max(c.r, max(c.g, c.b));
            return corte > 0.0 ? c * smoothstep(corte, corte * 1.8, luz) : c;
        }
        void main() {
            vec3 c = ler(0.0) * 0.196;
            c += (ler(1.41) + ler(-1.41)) * 0.297;
            c += (ler(3.29) + ler(-3.29)) * 0.0945;
            c += (ler(5.18) + ler(-5.18)) * 0.0104;
            gl_FragColor = vec4(c, 1.0);
        }`);
    const final = passo({
        nitida: { value: cheia.texture }, fundura: { value: cheia.depthTexture }, borrada: { value: meiaA.texture },
        brilho: { value: brilhoA.texture }, largo: { value: largoA.texture },
        perto: { value: 0.1 }, longe: { value: 1000 }, foco: { value: 12 }, proporcao: { value: 1 },
    }, `
        uniform sampler2D nitida, fundura, borrada, brilho, largo;
        uniform float perto, longe, foco, proporcao; varying vec2 vUv;
        void main() {
            float d = texture2D(fundura, vUv).r;
            float z = perto * longe / (longe - d * (longe - perto));
            // Miniatura: o meio fica nítido; o primeiro plano e o fundo, macios.
            float borrao = smoothstep(foco * 0.72, foco * 0.42, z) + smoothstep(foco * 3.5, foco * 16.0, z) * ${fundoMacio.toFixed(2)};
            borrao = clamp(max(borrao, smoothstep(0.2, 0.0, vUv.y) * 0.8), 0.0, 1.0);
            vec3 c = mix(texture2D(nitida, vUv).rgb, texture2D(borrada, vUv).rgb, borrao);
            c += texture2D(brilho, vUv).rgb * 0.35 + texture2D(largo, vUv).rgb * 0.4;

            c = 1.0 - exp(-c * 1.35);
            c = pow(c, vec3(1.0 / 2.2));
            float cinza = dot(c, vec3(0.3, 0.59, 0.11));
            c = max(mix(vec3(cinza), c, 1.1), 0.0);
            c = mix(c, c * c * (3.0 - 2.0 * c), 0.4);
            c *= mix(vec3(0.93, 1.0, 1.06), vec3(1.05, 1.01, 0.94), cinza);      // sombra fria, luz quente
            vec2 v = (vUv - 0.5) * vec2(min(proporcao, 1.4), 1.0);
            c *= 1.0 - smoothstep(0.35, 0.95, length(v)) * 0.5;
            gl_FragColor = vec4(c, 1.0);
        }`);

    function ajustarTamanho(largura, altura) {
        cheia.setSize(largura, altura);
        const dividir = (alvos, n) => alvos.forEach(a => a.setSize(Math.ceil(largura / n), Math.ceil(altura / n)));
        dividir([meiaA, meiaB], 3);
        dividir([brilhoA, brilhoB], 4);
        dividir([largoA, largoB], 12);
        final.uniforms.proporcao.value = largura / altura;
    }

    function pintar(material, destino) {
        folha.material = material;
        renderizador.setRenderTarget(destino);
        renderizador.render(tela, reta);
    }

    function borrarEm(origem, a, b, corte, forca) {
        const { imagem, salto, corte: limite } = borrar.uniforms;
        imagem.value = origem.texture;
        limite.value = corte;
        salto.value.set(forca / a.width, 0);
        pintar(borrar, b);
        imagem.value = b.texture;
        limite.value = 0;
        salto.value.set(0, forca / a.height);
        pintar(borrar, a);
    }

    function desenhar(cena, camera, foco) {
        renderizador.setRenderTarget(cheia);
        renderizador.render(cena, camera);
        borrarEm(cheia, meiaA, meiaB, 0, 1);
        borrarEm(meiaA, brilhoA, brilhoB, 0.7, 1);
        borrarEm(brilhoA, largoA, largoB, 0, 1.4);
        final.uniforms.foco.value = foco;
        final.uniforms.perto.value = camera.near;
        final.uniforms.longe.value = camera.far;
        pintar(final, null);
    }

    return { ajustarTamanho, desenhar };
}
