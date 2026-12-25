import{r as k,J as q,P as Se,B as ze,V as C,u as O,s as Ce,w as Le,X as De,y as Re,H as Ie,t as ie,z as Pe,G as Be,Y as Ue,q as We,b as Fe,Z as ne,m as Ge,n as ve,T as re,_ as N,$ as se,a0 as ae,a1 as ke,a2 as qe,a3 as Oe,a4 as Ne}from"./three-part-01.js";import{M as F,P as He,C as Xe,d as Ye,B as $e,S as H,a as Ke,e as X,U as Ze,f as Je}from"./three-part-03.js";import{O as Qe}from"./three-part-06.js";import{a1 as je}from"./three-part-04.js";const B=4,oe=[.125,.215,.35,.446,.526,.582],R=20,Y=new Qe,ue=new Xe;let $=null,K=0,Z=0,J=!1;const I=(1+Math.sqrt(5))/2,U=1/I,ce=[new C(-I,U,0),new C(I,U,0),new C(-U,0,I),new C(U,0,I),new C(0,I,-U),new C(0,I,U),new C(-1,1,-1),new C(1,1,-1),new C(-1,1,1),new C(1,1,1)];class le{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(e,t=0,n=.1,r=100){$=this._renderer.getRenderTarget(),K=this._renderer.getActiveCubeFace(),Z=this._renderer.getActiveMipmapLevel(),J=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(256);const s=this._allocateTargets();return s.depthBuffer=!0,this._sceneToCubeUV(e,n,r,s),t>0&&this._blur(s,0,0,t),this._applyPMREM(s),this._cleanup(s),s}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=he(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=de(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodPlanes.length;e++)this._lodPlanes[e].dispose()}_cleanup(e){this._renderer.setRenderTarget($,K,Z),this._renderer.xr.enabled=J,e.scissorTest=!1,G(e,0,0,e.width,e.height)}_fromTexture(e,t){e.mapping===k||e.mapping===q?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),$=this._renderer.getRenderTarget(),K=this._renderer.getActiveCubeFace(),Z=this._renderer.getActiveMipmapLevel(),J=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;const n=t||this._allocateTargets();return this._textureToCubeUV(e,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){const e=3*Math.max(this._cubeSize,112),t=4*this._cubeSize,n={magFilter:ie,minFilter:ie,generateMipmaps:!1,type:Ie,format:Re,colorSpace:De,depthBuffer:!1},r=fe(e,t,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==t){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=fe(e,t,n);const{_lodMax:s}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=et(s)),this._blurMaterial=tt(s,e,t)}return r}_compileMaterial(e){const t=new F(this._lodPlanes[0],e);this._renderer.compile(t,Y)}_sceneToCubeUV(e,t,n,r){const a=new He(90,1,t,n),l=[1,-1,1,1,1,1],f=[1,1,1,-1,-1,-1],h=this._renderer,c=h.autoClear,u=h.toneMapping;h.getClearColor(ue),h.toneMapping=Se,h.autoClear=!1;const d=new Ye({name:"PMREM.Background",side:ze,depthWrite:!1,depthTest:!1}),p=new F(new $e,d);let _=!1;const g=e.background;g?g.isColor&&(d.color.copy(g),e.background=null,_=!0):(d.color.copy(ue),_=!0);for(let m=0;m<6;m++){const T=m%3;T===0?(a.up.set(0,l[m],0),a.lookAt(f[m],0,0)):T===1?(a.up.set(0,0,l[m]),a.lookAt(0,f[m],0)):(a.up.set(0,l[m],0),a.lookAt(0,0,f[m]));const b=this._cubeSize;G(r,T*b,m>2?b:0,b,b),h.setRenderTarget(r),_&&h.render(p,a),h.render(e,a)}p.geometry.dispose(),p.material.dispose(),h.toneMapping=u,h.autoClear=c,e.background=g}_textureToCubeUV(e,t){const n=this._renderer,r=e.mapping===k||e.mapping===q;r?(this._cubemapMaterial===null&&(this._cubemapMaterial=he()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=de());const s=r?this._cubemapMaterial:this._equirectMaterial,o=new F(this._lodPlanes[0],s),a=s.uniforms;a.envMap.value=e;const l=this._cubeSize;G(t,0,0,3*l,2*l),n.setRenderTarget(t),n.render(o,Y)}_applyPMREM(e){const t=this._renderer,n=t.autoClear;t.autoClear=!1;const r=this._lodPlanes.length;for(let s=1;s<r;s++){const o=Math.sqrt(this._sigmas[s]*this._sigmas[s]-this._sigmas[s-1]*this._sigmas[s-1]),a=ce[(r-s-1)%ce.length];this._blur(e,s-1,s,o,a)}t.autoClear=n}_blur(e,t,n,r,s){const o=this._pingPongRenderTarget;this._halfBlur(e,o,t,n,r,"latitudinal",s),this._halfBlur(o,e,n,n,r,"longitudinal",s)}_halfBlur(e,t,n,r,s,o,a){const l=this._renderer,f=this._blurMaterial;o!=="latitudinal"&&o!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");const h=3,c=new F(this._lodPlanes[r],f),u=f.uniforms,d=this._sizeLods[n]-1,p=isFinite(s)?Math.PI/(2*d):2*Math.PI/(2*R-1),_=s/p,g=isFinite(s)?1+Math.floor(h*_):R;g>R&&console.warn(`sigmaRadians, ${s}, is too large and will clip, as it requested ${g} samples when the maximum is set to ${R}`);const m=[];let T=0;for(let M=0;M<R;++M){const z=M/_,L=Math.exp(-z*z/2);m.push(L),M===0?T+=L:M<g&&(T+=2*L)}for(let M=0;M<m.length;M++)m[M]=m[M]/T;u.envMap.value=e.texture,u.samples.value=g,u.weights.value=m,u.latitudinal.value=o==="latitudinal",a&&(u.poleAxis.value=a);const{_lodMax:b}=this;u.dTheta.value=p,u.mipInt.value=b-n;const E=this._sizeLods[r],V=3*E*(r>b-B?r-b+B:0),x=4*(this._cubeSize-E);G(t,V,x,3*E,2*E),l.setRenderTarget(t),l.render(c,Y)}}function et(i){const e=[],t=[],n=[];let r=i;const s=i-B+1+oe.length;for(let o=0;o<s;o++){const a=Math.pow(2,r);t.push(a);let l=1/a;o>i-B?l=oe[o-i+B-1]:o===0&&(l=0),n.push(l);const f=1/(a-2),h=-f,c=1+f,u=[h,h,c,h,c,c,h,h,c,c,h,c],d=6,p=6,_=3,g=2,m=1,T=new Float32Array(_*p*d),b=new Float32Array(g*p*d),E=new Float32Array(m*p*d);for(let x=0;x<d;x++){const M=x%3*2/3-1,z=x>2?0:-1,L=[M,z,0,M+2/3,z,0,M+2/3,z+1,0,M,z,0,M+2/3,z+1,0,M,z+1,0];T.set(L,_*p*x),b.set(u,g*p*x);const D=[x,x,x,x,x,x];E.set(D,m*p*x)}const V=new Ke;V.setAttribute("position",new X(T,_)),V.setAttribute("uv",new X(b,g)),V.setAttribute("faceIndex",new X(E,m)),e.push(V),r>B&&r--}return{lodPlanes:e,sizeLods:t,sigmas:n}}function fe(i,e,t){const n=new Ce(i,e,t);return n.texture.mapping=Le,n.texture.name="PMREM.cubeUv",n.scissorTest=!0,n}function G(i,e,t,n,r){i.viewport.set(e,t,n,r),i.scissor.set(e,t,n,r)}function tt(i,e,t){const n=new Float32Array(R),r=new C(0,1,0);return new H({name:"SphericalGaussianBlur",defines:{n:R,CUBEUV_TEXEL_WIDTH:1/e,CUBEUV_TEXEL_HEIGHT:1/t,CUBEUV_MAX_MIP:`${i}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:n},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:r}},vertexShader:Q(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:O,depthTest:!1,depthWrite:!1})}function de(){return new H({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:Q(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:O,depthTest:!1,depthWrite:!1})}function he(){return new H({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Q(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:O,depthTest:!1,depthWrite:!1})}function Q(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}function it(i){let e=new WeakMap,t=null;function n(a){if(a&&a.isTexture){const l=a.mapping,f=l===Pe||l===Be,h=l===k||l===q;if(f||h){let c=e.get(a);const u=c!==void 0?c.texture.pmremVersion:0;if(a.isRenderTargetTexture&&a.pmremVersion!==u)return t===null&&(t=new le(i)),c=f?t.fromEquirectangular(a,c):t.fromCubemap(a,c),c.texture.pmremVersion=a.pmremVersion,e.set(a,c),c.texture;if(c!==void 0)return c.texture;{const d=a.image;return f&&d&&d.height>0||h&&d&&r(d)?(t===null&&(t=new le(i)),c=f?t.fromEquirectangular(a):t.fromCubemap(a),c.texture.pmremVersion=a.pmremVersion,e.set(a,c),a.addEventListener("dispose",s),c.texture):null}}}return a}function r(a){let l=0;const f=6;for(let h=0;h<f;h++)a[h]!==void 0&&l++;return l===f}function s(a){const l=a.target;l.removeEventListener("dispose",s);const f=e.get(l);f!==void 0&&(e.delete(l),f.dispose())}function o(){e=new WeakMap,t!==null&&(t.dispose(),t=null)}return{get:n,dispose:o}}function nt(i){const e={};function t(n){if(e[n]!==void 0)return e[n];let r;switch(n){case"WEBGL_depth_texture":r=i.getExtension("WEBGL_depth_texture")||i.getExtension("MOZ_WEBGL_depth_texture")||i.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":r=i.getExtension("EXT_texture_filter_anisotropic")||i.getExtension("MOZ_EXT_texture_filter_anisotropic")||i.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":r=i.getExtension("WEBGL_compressed_texture_s3tc")||i.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":r=i.getExtension("WEBGL_compressed_texture_pvrtc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:r=i.getExtension(n)}return e[n]=r,r}return{has:function(n){return t(n)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(n){const r=t(n);return r===null&&Ue("THREE.WebGLRenderer: "+n+" extension not supported."),r}}}function rt(i,e,t,n){const r={},s=new WeakMap;function o(c){const u=c.target;u.index!==null&&e.remove(u.index);for(const p in u.attributes)e.remove(u.attributes[p]);for(const p in u.morphAttributes){const _=u.morphAttributes[p];for(let g=0,m=_.length;g<m;g++)e.remove(_[g])}u.removeEventListener("dispose",o),delete r[u.id];const d=s.get(u);d&&(e.remove(d),s.delete(u)),n.releaseStatesOfGeometry(u),u.isInstancedBufferGeometry===!0&&delete u._maxInstanceCount,t.memory.geometries--}function a(c,u){return r[u.id]===!0||(u.addEventListener("dispose",o),r[u.id]=!0,t.memory.geometries++),u}function l(c){const u=c.attributes;for(const p in u)e.update(u[p],i.ARRAY_BUFFER);const d=c.morphAttributes;for(const p in d){const _=d[p];for(let g=0,m=_.length;g<m;g++)e.update(_[g],i.ARRAY_BUFFER)}}function f(c){const u=[],d=c.index,p=c.attributes.position;let _=0;if(d!==null){const T=d.array;_=d.version;for(let b=0,E=T.length;b<E;b+=3){const V=T[b+0],x=T[b+1],M=T[b+2];u.push(V,x,x,M,M,V)}}else if(p!==void 0){const T=p.array;_=p.version;for(let b=0,E=T.length/3-1;b<E;b+=3){const V=b+0,x=b+1,M=b+2;u.push(V,x,x,M,M,V)}}else return;const g=new(We(u)?Ze:Je)(u,1);g.version=_;const m=s.get(c);m&&e.remove(m),s.set(c,g)}function h(c){const u=s.get(c);if(u){const d=c.index;d!==null&&u.version<d.version&&f(c)}else f(c);return s.get(c)}return{get:a,update:l,getWireframeAttribute:h}}function st(i,e,t){let n;function r(u){n=u}let s,o;function a(u){s=u.type,o=u.bytesPerElement}function l(u,d){i.drawElements(n,d,s,u*o),t.update(d,n,1)}function f(u,d,p){p!==0&&(i.drawElementsInstanced(n,d,s,u*o,p),t.update(d,n,p))}function h(u,d,p){if(p===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,d,0,s,u,0,p);let g=0;for(let m=0;m<p;m++)g+=d[m];t.update(g,n,1)}function c(u,d,p,_){if(p===0)return;const g=e.get("WEBGL_multi_draw");if(g===null)for(let m=0;m<u.length;m++)f(u[m]/o,d[m],_[m]);else{g.multiDrawElementsInstancedWEBGL(n,d,0,s,u,0,_,0,p);let m=0;for(let T=0;T<p;T++)m+=d[T];for(let T=0;T<_.length;T++)t.update(m,n,_[T])}}this.setMode=r,this.setIndex=a,this.render=l,this.renderInstances=f,this.renderMultiDraw=h,this.renderMultiDrawInstances=c}function at(i){const e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function n(s,o,a){switch(t.calls++,o){case i.TRIANGLES:t.triangles+=a*(s/3);break;case i.LINES:t.lines+=a*(s/2);break;case i.LINE_STRIP:t.lines+=a*(s-1);break;case i.LINE_LOOP:t.lines+=a*s;break;case i.POINTS:t.points+=a*s;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",o);break}}function r(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:r,update:n}}function ot(i,e,t){const n=new WeakMap,r=new Fe;function s(o,a,l){const f=o.morphTargetInfluences,h=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,c=h!==void 0?h.length:0;let u=n.get(a);if(u===void 0||u.count!==c){let L=function(){M.dispose(),n.delete(a),a.removeEventListener("dispose",L)};u!==void 0&&u.texture.dispose();const d=a.morphAttributes.position!==void 0,p=a.morphAttributes.normal!==void 0,_=a.morphAttributes.color!==void 0,g=a.morphAttributes.position||[],m=a.morphAttributes.normal||[],T=a.morphAttributes.color||[];let b=0;d===!0&&(b=1),p===!0&&(b=2),_===!0&&(b=3);let E=a.attributes.position.count*b,V=1;E>e.maxTextureSize&&(V=Math.ceil(E/e.maxTextureSize),E=e.maxTextureSize);const x=new Float32Array(E*V*4*c),M=new ne(x,E,V,c);M.type=Ge,M.needsUpdate=!0;const z=b*4;for(let D=0;D<c;D++){const ee=g[D],Ae=m[D],te=T[D],A=E*V*4*D;for(let P=0;P<ee.count;P++){const S=P*z;d===!0&&(r.fromBufferAttribute(ee,P),x[A+S+0]=r.x,x[A+S+1]=r.y,x[A+S+2]=r.z,x[A+S+3]=0),p===!0&&(r.fromBufferAttribute(Ae,P),x[A+S+4]=r.x,x[A+S+5]=r.y,x[A+S+6]=r.z,x[A+S+7]=0),_===!0&&(r.fromBufferAttribute(te,P),x[A+S+8]=r.x,x[A+S+9]=r.y,x[A+S+10]=r.z,x[A+S+11]=te.itemSize===4?r.w:1)}}u={count:c,texture:M,size:new ve(E,V)},n.set(a,u),a.addEventListener("dispose",L)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)l.getUniforms().setValue(i,"morphTexture",o.morphTexture,t);else{let d=0;for(let _=0;_<f.length;_++)d+=f[_];const p=a.morphTargetsRelative?1:1-d;l.getUniforms().setValue(i,"morphTargetBaseInfluence",p),l.getUniforms().setValue(i,"morphTargetInfluences",f)}l.getUniforms().setValue(i,"morphTargetsTexture",u.texture,t),l.getUniforms().setValue(i,"morphTargetsTextureSize",u.size)}return{update:s}}function ut(i,e,t,n){let r=new WeakMap;function s(l){const f=n.render.frame,h=l.geometry,c=e.get(l,h);if(r.get(c)!==f&&(e.update(c),r.set(c,f)),l.isInstancedMesh&&(l.hasEventListener("dispose",a)===!1&&l.addEventListener("dispose",a),r.get(l)!==f&&(t.update(l.instanceMatrix,i.ARRAY_BUFFER),l.instanceColor!==null&&t.update(l.instanceColor,i.ARRAY_BUFFER),r.set(l,f))),l.isSkinnedMesh){const u=l.skeleton;r.get(u)!==f&&(u.update(),r.set(u,f))}return c}function o(){r=new WeakMap}function a(l){const f=l.target;f.removeEventListener("dispose",a),t.remove(f.instanceMatrix),f.instanceColor!==null&&t.remove(f.instanceColor)}return{update:s,dispose:o}}class pe extends re{constructor(e,t,n,r,s,o,a,l,f,h=N){if(h!==N&&h!==se)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");n===void 0&&h===N&&(n=ke),n===void 0&&h===se&&(n=qe),super(null,r,s,o,a,l,h,n,f),this.isDepthTexture=!0,this.image={width:e,height:t},this.magFilter=a!==void 0?a:ae,this.minFilter=l!==void 0?l:ae,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.compareFunction=e.compareFunction,this}toJSON(e){const t=super.toJSON(e);return this.compareFunction!==null&&(t.compareFunction=this.compareFunction),t}}const me=new re,xe=new pe(1,1),_e=new ne,ge=new Oe,be=new je,Me=[],Te=[],Ee=new Float32Array(16),ye=new Float32Array(9),we=new Float32Array(4);function W(i,e,t){const n=i[0];if(n<=0||n>0)return i;const r=e*t;let s=Me[r];if(s===void 0&&(s=new Float32Array(r),Me[r]=s),e!==0){n.toArray(s,0);for(let o=1,a=0;o!==e;++o)a+=t,i[o].toArray(s,a)}return s}function y(i,e){if(i.length!==e.length)return!1;for(let t=0,n=i.length;t<n;t++)if(i[t]!==e[t])return!1;return!0}function w(i,e){for(let t=0,n=e.length;t<n;t++)i[t]=e[t]}function v(i,e){let t=Te[e];t===void 0&&(t=new Int32Array(e),Te[e]=t);for(let n=0;n!==e;++n)t[n]=i.allocateTextureUnit();return t}function ct(i,e){const t=this.cache;t[0]!==e&&(i.uniform1f(this.addr,e),t[0]=e)}function lt(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(y(t,e))return;i.uniform2fv(this.addr,e),w(t,e)}}function ft(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(i.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(y(t,e))return;i.uniform3fv(this.addr,e),w(t,e)}}function dt(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(y(t,e))return;i.uniform4fv(this.addr,e),w(t,e)}}function ht(i,e){const t=this.cache,n=e.elements;if(n===void 0){if(y(t,e))return;i.uniformMatrix2fv(this.addr,!1,e),w(t,e)}else{if(y(t,n))return;we.set(n),i.uniformMatrix2fv(this.addr,!1,we),w(t,n)}}function pt(i,e){const t=this.cache,n=e.elements;if(n===void 0){if(y(t,e))return;i.uniformMatrix3fv(this.addr,!1,e),w(t,e)}else{if(y(t,n))return;ye.set(n),i.uniformMatrix3fv(this.addr,!1,ye),w(t,n)}}function mt(i,e){const t=this.cache,n=e.elements;if(n===void 0){if(y(t,e))return;i.uniformMatrix4fv(this.addr,!1,e),w(t,e)}else{if(y(t,n))return;Ee.set(n),i.uniformMatrix4fv(this.addr,!1,Ee),w(t,n)}}function xt(i,e){const t=this.cache;t[0]!==e&&(i.uniform1i(this.addr,e),t[0]=e)}function _t(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(y(t,e))return;i.uniform2iv(this.addr,e),w(t,e)}}function gt(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(y(t,e))return;i.uniform3iv(this.addr,e),w(t,e)}}function bt(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(y(t,e))return;i.uniform4iv(this.addr,e),w(t,e)}}function Mt(i,e){const t=this.cache;t[0]!==e&&(i.uniform1ui(this.addr,e),t[0]=e)}function Tt(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(y(t,e))return;i.uniform2uiv(this.addr,e),w(t,e)}}function Et(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(y(t,e))return;i.uniform3uiv(this.addr,e),w(t,e)}}function yt(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(y(t,e))return;i.uniform4uiv(this.addr,e),w(t,e)}}function wt(i,e,t){const n=this.cache,r=t.allocateTextureUnit();n[0]!==r&&(i.uniform1i(this.addr,r),n[0]=r);let s;this.type===i.SAMPLER_2D_SHADOW?(xe.compareFunction=Ne,s=xe):s=me,t.setTexture2D(e||s,r)}function Vt(i,e,t){const n=this.cache,r=t.allocateTextureUnit();n[0]!==r&&(i.uniform1i(this.addr,r),n[0]=r),t.setTexture3D(e||ge,r)}function At(i,e,t){const n=this.cache,r=t.allocateTextureUnit();n[0]!==r&&(i.uniform1i(this.addr,r),n[0]=r),t.setTextureCube(e||be,r)}function St(i,e,t){const n=this.cache,r=t.allocateTextureUnit();n[0]!==r&&(i.uniform1i(this.addr,r),n[0]=r),t.setTexture2DArray(e||_e,r)}function zt(i){switch(i){case 5126:return ct;case 35664:return lt;case 35665:return ft;case 35666:return dt;case 35674:return ht;case 35675:return pt;case 35676:return mt;case 5124:case 35670:return xt;case 35667:case 35671:return _t;case 35668:case 35672:return gt;case 35669:case 35673:return bt;case 5125:return Mt;case 36294:return Tt;case 36295:return Et;case 36296:return yt;case 35678:case 36198:case 36298:case 36306:case 35682:return wt;case 35679:case 36299:case 36307:return Vt;case 35680:case 36300:case 36308:case 36293:return At;case 36289:case 36303:case 36311:case 36292:return St}}function Ct(i,e){i.uniform1fv(this.addr,e)}function Lt(i,e){const t=W(e,this.size,2);i.uniform2fv(this.addr,t)}function Dt(i,e){const t=W(e,this.size,3);i.uniform3fv(this.addr,t)}function Rt(i,e){const t=W(e,this.size,4);i.uniform4fv(this.addr,t)}function It(i,e){const t=W(e,this.size,4);i.uniformMatrix2fv(this.addr,!1,t)}function Pt(i,e){const t=W(e,this.size,9);i.uniformMatrix3fv(this.addr,!1,t)}function Bt(i,e){const t=W(e,this.size,16);i.uniformMatrix4fv(this.addr,!1,t)}function Ut(i,e){i.uniform1iv(this.addr,e)}function Wt(i,e){i.uniform2iv(this.addr,e)}function Ft(i,e){i.uniform3iv(this.addr,e)}function Gt(i,e){i.uniform4iv(this.addr,e)}function vt(i,e){i.uniform1uiv(this.addr,e)}function kt(i,e){i.uniform2uiv(this.addr,e)}function qt(i,e){i.uniform3uiv(this.addr,e)}function Ot(i,e){i.uniform4uiv(this.addr,e)}function Nt(i,e,t){const n=this.cache,r=e.length,s=v(t,r);y(n,s)||(i.uniform1iv(this.addr,s),w(n,s));for(let o=0;o!==r;++o)t.setTexture2D(e[o]||me,s[o])}function Ht(i,e,t){const n=this.cache,r=e.length,s=v(t,r);y(n,s)||(i.uniform1iv(this.addr,s),w(n,s));for(let o=0;o!==r;++o)t.setTexture3D(e[o]||ge,s[o])}function Xt(i,e,t){const n=this.cache,r=e.length,s=v(t,r);y(n,s)||(i.uniform1iv(this.addr,s),w(n,s));for(let o=0;o!==r;++o)t.setTextureCube(e[o]||be,s[o])}function Yt(i,e,t){const n=this.cache,r=e.length,s=v(t,r);y(n,s)||(i.uniform1iv(this.addr,s),w(n,s));for(let o=0;o!==r;++o)t.setTexture2DArray(e[o]||_e,s[o])}function $t(i){switch(i){case 5126:return Ct;case 35664:return Lt;case 35665:return Dt;case 35666:return Rt;case 35674:return It;case 35675:return Pt;case 35676:return Bt;case 5124:case 35670:return Ut;case 35667:case 35671:return Wt;case 35668:case 35672:return Ft;case 35669:case 35673:return Gt;case 5125:return vt;case 36294:return kt;case 36295:return qt;case 36296:return Ot;case 35678:case 36198:case 36298:case 36306:case 35682:return Nt;case 35679:case 36299:case 36307:return Ht;case 35680:case 36300:case 36308:case 36293:return Xt;case 36289:case 36303:case 36311:case 36292:return Yt}}class Kt{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=zt(t.type)}}class Zt{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=$t(t.type)}}class Jt{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){const r=this.seq;for(let s=0,o=r.length;s!==o;++s){const a=r[s];a.setValue(e,t[a.id],n)}}}const j=/(\w+)(\])?(\[|\.)?/g;function Ve(i,e){i.seq.push(e),i.map[e.id]=e}function Qt(i,e,t){const n=i.name,r=n.length;for(j.lastIndex=0;;){const s=j.exec(n),o=j.lastIndex;let a=s[1];const l=s[2]==="]",f=s[3];if(l&&(a=a|0),f===void 0||f==="["&&o+2===r){Ve(t,f===void 0?new Kt(a,i,e):new Zt(a,i,e));break}else{let c=t.map[a];c===void 0&&(c=new Jt(a),Ve(t,c)),t=c}}}class jt{constructor(e,t){this.seq=[],this.map={};const n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){const s=e.getActiveUniform(t,r),o=e.getUniformLocation(t,s.name);Qt(s,o,this)}}setValue(e,t,n,r){const s=this.map[t];s!==void 0&&s.setValue(e,n,r)}setOptional(e,t,n){const r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let s=0,o=t.length;s!==o;++s){const a=t[s],l=n[a.id];l.needsUpdate!==!1&&a.setValue(e,l.value,r)}}static seqWithValue(e,t){const n=[];for(let r=0,s=e.length;r!==s;++r){const o=e[r];o.id in t&&n.push(o)}return n}}function ei(i,e,t){const n=i.createShader(e);return i.shaderSource(n,t),i.compileShader(n),n}export{pe as D,ei as W,jt as a,nt as b,at as c,it as d,rt as e,ut as f,ot as g,st as h};
