import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

// Keep the workshop close to a 640 by 400 display. Only scale by whole
// pixels where possible so a one-pixel wire stays legible as it moves.
export function pixelSize(w, h) {
  const scale = Math.max(1, Math.round(Math.min(w / 540, h / 360)))
  return [Math.round(w / scale), Math.round(h / scale)]
}

// Render a 2x2 sample of the actual 3D scene for each sprite pixel. Resolve
// coverage before outlining so internal seams, lettering and fine spokes
// survive camera motion. The same paint pass is used for the parts bin.
export class PixelPaint {
  constructor() {
    this.buffer = new T.WebGLRenderTarget(2, 2, {
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
      colorSpace: T.SRGBColorSpace,
      generateMipmaps: false,
    })
    this.quad = new FullScreenQuad(
      new T.ShaderMaterial({
        uniforms: {
          art: { value: this.buffer.texture },
          pixel: { value: new T.Vector2() },
        },
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
        vertexShader: `
        varying vec2 coord;
        void main(){
          coord=uv;
          gl_Position=vec4(position.xy,0.0,1.0);
        }
      `,
        fragmentShader: `
        varying vec2 coord;
        uniform sampler2D art;
        uniform vec2 pixel;

        // Ordered screen on a 4x4 grid. Anchor it to the output raster, not
        // the camera, to avoid crawling noise in highlights and long walls.
        float screen(vec2 p) {
          vec2 a=mod(p,2.0);
          vec2 b=mod(floor(p*.5),2.0);
          return (4.0*(2.0*a.x+3.0*a.y-4.0*a.x*a.y)
                + 2.0*b.x+3.0*b.y-4.0*b.x*b.y-7.5)/16.0;
        }
        void main(){
          vec4 s=texture2D(art,coord);
          vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
          vec4 left=texture2D(art,coord-dx), right=texture2D(art,coord+dx);
          vec4 down=texture2D(art,coord-dy), up=texture2D(art,coord+dy);
          vec4 cover=vec4(left.a,right.a,down.a,up.a);
          float neighbor=max(max(cover.x,cover.y),max(cover.z,cover.w));
          vec3 ink=vec3(.035,.024,.09);
          // Mark the first clear pixel outside a solid edge. Keep dark
          // one-pixel wires narrow and allow transparent guides through.
          if(s.a<.49){
            vec3 edge=max(max(left.rgb,right.rgb),max(up.rgb,down.rgb));
            if(neighbor>=.49 && max(max(edge.r,edge.g),edge.b)>.055){
              gl_FragColor=vec4(ink,1.);
            } else if (s.a>.21 && max(max(s.r,s.g),s.b)<.04) {
              gl_FragColor=vec4(ink,1.);
            } else {
              // The target contains premultiplied linear light. Apply the
              // display curve to straight colour so halos stay luminous.
              vec3 glow=pow(clamp(s.rgb/max(s.a,.001),0.,1.),vec3(.455));
              gl_FragColor=vec4(glow*s.a,s.a);
            }
            return;
          }
          vec3 c=pow(max(s.rgb/max(s.a,.001),vec3(0.)),vec3(.455));
          float l=dot(c,vec3(.28,.57,.15));
          // Favour the local pigment over reflected light. Deep cool
          // shadows and warm highlights share the same 16-step colour ramp.
          c=mix(vec3(l),c,1.24);
          c=(c-.42)*1.15+.4;
          float d=screen(floor(gl_FragCoord.xy));
          c=clamp(c,ink,vec3(1.));
          c=floor(c*15.+.5+d*.85)/15.;
          gl_FragColor=vec4(c,1.);
        }
      `,
      }),
    )
  }
  draw(renderer, scene, camera, target = null) {
    const w = target?.width ?? renderer.domElement.width
    const h = target?.height ?? renderer.domElement.height
    this.buffer.setSize(w * 2, h * 2)
    this.quad.material.uniforms.pixel.value.set(1 / w, 1 / h)
    renderer.setRenderTarget(this.buffer)
    renderer.render(scene, camera)
    renderer.setRenderTarget(target)
    this.quad.render(renderer)
  }
}
