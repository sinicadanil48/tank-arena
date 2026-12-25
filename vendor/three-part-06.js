import{M as b,n as W,V as ce,w as ue,B as me,C as ee,x as ae,F as pe,I as _e,H as de,U as fe,m as ge,y as ve,z as ne,G as te,r as he,J as xe}from"./three-part-01.js";import{C as O,m as B,M as re,B as be,S as ie,c as le,g as Se,b as Me}from"./three-part-03.js";import{c as we,l as Ae,a as Ee,b as Te,d as ye,e as Pe,f as Ce,g as Re,h as ke,i as Le,j as De,k as Ie,m as Ne,n as Ue,o as Oe,p as Be,q as ze,r as Ve,s as Fe,t as Ge,u as He,v as We,w as Xe,x as je,y as $e,z as qe,A as Ze,B as Ye,C as Ke,D as Je,E as Qe,F as ea,G as aa,H as na,I as ta,J as ra,K as ia,L as la,M as sa,N as oa,O as ca,P as ua,Q as ma,R as pa,S as _a,T as da,U as fa,V as ga,W as va,X as ha,Y as xa,Z as ba,_ as Sa,$ as Ma,a0 as wa}from"./three-part-04.js";import{E as Aa,M as Ea}from"./three-part-02.js";import{f as Ta,v as ya,a as Pa,b as Ca,c as Ra,d as ka,t as La,w as Da,u as Ia,e as Na,g as Ua,h as Oa,i as Ba,j as za,s as Va,k as Fa,l as Ga,m as Ha,n as Wa,o as Xa,p as ja,q as $a,r as qa,x as Za,y as Ya,z as Ka,A as Ja,B as Qa,C as en,D as an,E as nn,F as tn,G as rn,H as ln,I as sn,J as on,K as cn,L as un,M as mn,N as pn,O as _n,P as dn,Q as fn,R as gn,S as vn,T as hn,U as xn,V as bn,W as Sn,X as Mn,Y as wn,Z as An,_ as En,$ as Tn,a0 as yn,a1 as Pn,a2 as Cn,a3 as Rn,a4 as kn,a5 as Ln,a6 as Dn}from"./three-part-05.js";const In=`
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>

// This is used for computing an equivalent of gl_FragCoord.z that is as high precision as possible.
// Some platforms compute gl_FragCoord at a lower precision which makes the manually computed value better for
// depth-based postprocessing effects. Reproduced on iPad with A10 processor / iPadOS 13.3.1.
varying vec2 vHighPrecisionZW;

void main() {

	#include <uv_vertex>

	#include <batching_vertex>
	#include <skinbase_vertex>

	#include <morphinstance_vertex>

	#ifdef USE_DISPLACEMENTMAP

		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>

	#endif

	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>

	vHighPrecisionZW = gl_Position.zw;

}
`,Nn=`
#if DEPTH_PACKING == 3200

	uniform float opacity;

#endif

#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>

varying vec2 vHighPrecisionZW;

void main() {

	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>

	#if DEPTH_PACKING == 3200

		diffuseColor.a = opacity;

	#endif

	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>

	#include <logdepthbuf_fragment>

	// Higher precision equivalent of gl_FragCoord.z. This assumes depthRange has been left to its default values.
	float fragCoordZ = 0.5 * vHighPrecisionZW[0] / vHighPrecisionZW[1] + 0.5;

	#if DEPTH_PACKING == 3200

		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );

	#elif DEPTH_PACKING == 3201

		gl_FragColor = packDepthToRGBA( fragCoordZ );

	#elif DEPTH_PACKING == 3202

		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );

	#elif DEPTH_PACKING == 3203

		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );

	#endif

}
`,Un=`
#define DISTANCE

varying vec3 vWorldPosition;

#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>

void main() {

	#include <uv_vertex>

	#include <batching_vertex>
	#include <skinbase_vertex>

	#include <morphinstance_vertex>

	#ifdef USE_DISPLACEMENTMAP

		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>

	#endif

	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>

	vWorldPosition = worldPosition.xyz;

}
`,On=`
#define DISTANCE

uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;

#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>

void main () {

	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>

	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>

	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist ); // clamp to [ 0, 1 ]

	gl_FragColor = packDepthToRGBA( dist );

}
`,Bn=`
varying vec3 vWorldDirection;

#include <common>

void main() {

	vWorldDirection = transformDirection( position, modelMatrix );

	#include <begin_vertex>
	#include <project_vertex>

}
`,zn=`
uniform sampler2D tEquirect;

varying vec3 vWorldDirection;

#include <common>

void main() {

	vec3 direction = normalize( vWorldDirection );

	vec2 sampleUV = equirectUv( direction );

	gl_FragColor = texture2D( tEquirect, sampleUV );

	#include <tonemapping_fragment>
	#include <colorspace_fragment>

}
`,Vn=`
uniform float scale;
attribute float lineDistance;

varying float vLineDistance;

#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>

void main() {

	vLineDistance = scale * lineDistance;

	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>

}
`,Fn=`
uniform vec3 diffuse;
uniform float opacity;

uniform float dashSize;
uniform float totalSize;

varying float vLineDistance;

#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>

void main() {

	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>

	if ( mod( vLineDistance, totalSize ) > dashSize ) {

		discard;

	}

	vec3 outgoingLight = vec3( 0.0 );

	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>

	outgoingLight = diffuseColor.rgb; // simple shader

	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>

}
`,Gn=`
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>

void main() {

	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>

	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )

		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>

	#endif

	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>

	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>

}
`,Hn=`
uniform vec3 diffuse;
uniform float opacity;

#ifndef FLAT_SHADED

	varying vec3 vNormal;

#endif

#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>

void main() {

	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>

	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>

	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );

	// accumulation (baked indirect lighting only)
	#ifdef USE_LIGHTMAP

		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;

	#else

		reflectedLight.indirectDiffuse += vec3( 1.0 );

	#endif

	// modulation
	#include <aomap_fragment>

	reflectedLight.indirectDiffuse *= diffuseColor.rgb;

	vec3 outgoingLight = reflectedLight.indirectDiffuse;

	#include <envmap_fragment>

	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>

}
`,Wn=`
#define LAMBERT

varying vec3 vViewPosition;

#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>

void main() {

	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>

	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>

	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>

	vViewPosition = - mvPosition.xyz;

	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>

}
`,Xn=`
#define LAMBERT

uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;

#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>

void main() {

	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>

	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;

	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>

	// accumulation
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>

	// modulation
	#include <aomap_fragment>

	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;

	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>

}
`,jn=`
#define MATCAP

varying vec3 vViewPosition;

#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>

#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>

void main() {

	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>

	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>

	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>

	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>

	vViewPosition = - mvPosition.xyz;

}
`,$n=`
#define MATCAP

uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;

varying vec3 vViewPosition;

#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>

void main() {

	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>

	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>

	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5; // 0.495 to remove artifacts caused by undersized matcap disks

	#ifdef USE_MATCAP

		vec4 matcapColor = texture2D( matcap, uv );

	#else

		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 ); // default if matcap is missing

	#endif

	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;

	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>

}
`,qn=`
#define NORMAL

#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )

	varying vec3 vViewPosition;

#endif

#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>

void main() {

	#include <uv_vertex>
	#include <batching_vertex>

	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>

	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>

#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )

	vViewPosition = - mvPosition.xyz;

#endif

}
`,Zn=`
#define NORMAL

uniform float opacity;

#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )

	varying vec3 vViewPosition;

#endif

#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>

void main() {

	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );

	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>

	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );

	#ifdef OPAQUE

		gl_FragColor.a = 1.0;

	#endif

}
`,Yn=`
#define PHONG

varying vec3 vViewPosition;

#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>

void main() {

	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>

	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>

	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>

	vViewPosition = - mvPosition.xyz;

	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>

}
`,Kn=`
#define PHONG

uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;

#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>

void main() {

	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>

	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;

	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>

	// accumulation
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>

	// modulation
	#include <aomap_fragment>

	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;

	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>

}
`,Jn=`
#define STANDARD

varying vec3 vViewPosition;

#ifdef USE_TRANSMISSION

	varying vec3 vWorldPosition;

#endif

#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>

void main() {

	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>

	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>

	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>

	vViewPosition = - mvPosition.xyz;

	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>

#ifdef USE_TRANSMISSION

	vWorldPosition = worldPosition.xyz;

#endif
}
`,Qn=`
#define STANDARD

#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif

uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;

#ifdef IOR
	uniform float ior;
#endif

#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;

	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif

	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif

#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif

#ifdef USE_DISPERSION
	uniform float dispersion;
#endif

#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif

#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;

	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif

	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif

#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;

	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif

varying vec3 vViewPosition;

#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>

void main() {

	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>

	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;

	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>

	// accumulation
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>

	// modulation
	#include <aomap_fragment>

	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;

	#include <transmission_fragment>

	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;

	#ifdef USE_SHEEN

		// Sheen energy compensation approximation calculation can be found at the end of
		// https://drive.google.com/file/d/1T0D1VSyR4AllqIJTQAraEIzjlb5h4FKH/view?usp=sharing
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );

		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;

	#endif

	#ifdef USE_CLEARCOAT

		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );

		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );

		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;

	#endif

	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>

}
`,et=`
#define TOON

varying vec3 vViewPosition;

#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>

void main() {

	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>

	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>

	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>

	vViewPosition = - mvPosition.xyz;

	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>

}
`,at=`
#define TOON

uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;

#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>

void main() {

	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>

	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;

	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>

	// accumulation
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>

	// modulation
	#include <aomap_fragment>

	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;

	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>

}
`,nt=`
uniform float size;
uniform float scale;

#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>

#ifdef USE_POINTS_UV

	varying vec2 vUv;
	uniform mat3 uvTransform;

#endif

void main() {

	#ifdef USE_POINTS_UV

		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;

	#endif

	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>

	gl_PointSize = size;

	#ifdef USE_SIZEATTENUATION

		bool isPerspective = isPerspectiveMatrix( projectionMatrix );

		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );

	#endif

	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>

}
`,tt=`
uniform vec3 diffuse;
uniform float opacity;

#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>

void main() {

	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>

	vec3 outgoingLight = vec3( 0.0 );

	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>

	outgoingLight = diffuseColor.rgb;

	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>

}
`,rt=`
#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>

void main() {

	#include <batching_vertex>

	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>

	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>

	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>

}
`,it=`
uniform vec3 color;
uniform float opacity;

#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>

void main() {

	#include <logdepthbuf_fragment>

	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );

	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>

}
`,lt=`
uniform float rotation;
uniform vec2 center;

#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>

void main() {

	#include <uv_vertex>

	vec4 mvPosition = modelViewMatrix[ 3 ];

	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );

	#ifndef USE_SIZEATTENUATION

		bool isPerspective = isPerspectiveMatrix( projectionMatrix );

		if ( isPerspective ) scale *= - mvPosition.z;

	#endif

	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;

	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;

	mvPosition.xy += rotatedPosition;

	gl_Position = projectionMatrix * mvPosition;

	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>

}
`,st=`
uniform vec3 diffuse;
uniform float opacity;

#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>

void main() {

	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>

	vec3 outgoingLight = vec3( 0.0 );

	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>

	outgoingLight = diffuseColor.rgb;

	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>

}
`,f={alphahash_fragment:ba,alphahash_pars_fragment:xa,alphamap_fragment:ha,alphamap_pars_fragment:va,alphatest_fragment:ga,alphatest_pars_fragment:fa,aomap_fragment:da,aomap_pars_fragment:_a,batching_pars_vertex:pa,batching_vertex:ma,begin_vertex:ua,beginnormal_vertex:ca,bsdfs:oa,iridescence_fragment:sa,bumpmap_pars_fragment:la,clipping_planes_fragment:ia,clipping_planes_pars_fragment:ra,clipping_planes_pars_vertex:ta,clipping_planes_vertex:na,color_fragment:aa,color_pars_fragment:ea,color_pars_vertex:Qe,color_vertex:Je,common:Ke,cube_uv_reflection_fragment:Ye,defaultnormal_vertex:Ze,displacementmap_pars_vertex:qe,displacementmap_vertex:$e,emissivemap_fragment:je,emissivemap_pars_fragment:Xe,colorspace_fragment:We,colorspace_pars_fragment:we,envmap_fragment:He,envmap_common_pars_fragment:Ge,envmap_pars_fragment:Fe,envmap_pars_vertex:Ve,envmap_physical_pars_fragment:ze,envmap_vertex:Be,fog_vertex:Oe,fog_pars_vertex:Ue,fog_fragment:Ne,fog_pars_fragment:Ie,gradientmap_pars_fragment:De,lightmap_pars_fragment:Le,lights_lambert_fragment:ke,lights_lambert_pars_fragment:Re,lights_pars_begin:Ce,lights_toon_fragment:Pe,lights_toon_pars_fragment:ye,lights_phong_fragment:Te,lights_phong_pars_fragment:Ee,lights_physical_fragment:Ae,lights_physical_pars_fragment:Dn,lights_fragment_begin:Ln,lights_fragment_maps:kn,lights_fragment_end:Rn,logdepthbuf_fragment:Cn,logdepthbuf_pars_fragment:Pn,logdepthbuf_pars_vertex:yn,logdepthbuf_vertex:Tn,map_fragment:En,map_pars_fragment:An,map_particle_fragment:wn,map_particle_pars_fragment:Mn,metalnessmap_fragment:Sn,metalnessmap_pars_fragment:bn,morphinstance_vertex:xn,morphcolor_vertex:hn,morphnormal_vertex:vn,morphtarget_pars_vertex:gn,morphtarget_vertex:fn,normal_fragment_begin:dn,normal_fragment_maps:_n,normal_pars_fragment:pn,normal_pars_vertex:mn,normal_vertex:un,normalmap_pars_fragment:cn,clearcoat_normal_fragment_begin:on,clearcoat_normal_fragment_maps:sn,clearcoat_pars_fragment:ln,iridescence_pars_fragment:rn,opaque_fragment:tn,packing:nn,premultiplied_alpha_fragment:an,project_vertex:en,dithering_fragment:Qa,dithering_pars_fragment:Ja,roughnessmap_fragment:Ka,roughnessmap_pars_fragment:Ya,shadowmap_pars_fragment:Za,shadowmap_pars_vertex:qa,shadowmap_vertex:$a,shadowmask_pars_fragment:ja,skinbase_vertex:Xa,skinning_pars_vertex:Wa,skinning_vertex:Ha,skinnormal_vertex:Ga,specularmap_fragment:Fa,specularmap_pars_fragment:Va,tonemapping_fragment:za,tonemapping_pars_fragment:La,transmission_fragment:Ba,transmission_pars_fragment:Oa,uv_pars_fragment:Ua,uv_pars_vertex:Na,uv_vertex:Ia,worldpos_vertex:Da,background_vert:ka,background_frag:Ra,backgroundCube_vert:Ca,backgroundCube_frag:Pa,cube_vert:ya,cube_frag:Ta,depth_vert:In,depth_frag:Nn,distanceRGBA_vert:Un,distanceRGBA_frag:On,equirect_vert:Bn,equirect_frag:zn,linedashed_vert:Vn,linedashed_frag:Fn,meshbasic_vert:Gn,meshbasic_frag:Hn,meshlambert_vert:Wn,meshlambert_frag:Xn,meshmatcap_vert:jn,meshmatcap_frag:$n,meshnormal_vert:qn,meshnormal_frag:Zn,meshphong_vert:Yn,meshphong_frag:Kn,meshphysical_vert:Jn,meshphysical_frag:Qn,meshtoon_vert:et,meshtoon_frag:at,points_vert:nt,points_frag:tt,shadow_vert:rt,shadow_frag:it,sprite_vert:lt,sprite_frag:st},a={common:{diffuse:{value:new O(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new b},alphaMap:{value:null},alphaMapTransform:{value:new b},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new b}},envmap:{envMap:{value:null},envMapRotation:{value:new b},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new b}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new b}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new b},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new b},normalScale:{value:new W(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new b},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new b}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new b}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new b}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new O(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new O(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new b},alphaTest:{value:0},uvTransform:{value:new b}},sprite:{diffuse:{value:new O(16777215)},opacity:{value:1},center:{value:new W(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new b},alphaMap:{value:null},alphaMapTransform:{value:new b},alphaTest:{value:0}}},G={basic:{uniforms:B([a.common,a.specularmap,a.envmap,a.aomap,a.lightmap,a.fog]),vertexShader:f.meshbasic_vert,fragmentShader:f.meshbasic_frag},lambert:{uniforms:B([a.common,a.specularmap,a.envmap,a.aomap,a.lightmap,a.emissivemap,a.bumpmap,a.normalmap,a.displacementmap,a.fog,a.lights,{emissive:{value:new O(0)}}]),vertexShader:f.meshlambert_vert,fragmentShader:f.meshlambert_frag},phong:{uniforms:B([a.common,a.specularmap,a.envmap,a.aomap,a.lightmap,a.emissivemap,a.bumpmap,a.normalmap,a.displacementmap,a.fog,a.lights,{emissive:{value:new O(0)},specular:{value:new O(1118481)},shininess:{value:30}}]),vertexShader:f.meshphong_vert,fragmentShader:f.meshphong_frag},standard:{uniforms:B([a.common,a.envmap,a.aomap,a.lightmap,a.emissivemap,a.bumpmap,a.normalmap,a.displacementmap,a.roughnessmap,a.metalnessmap,a.fog,a.lights,{emissive:{value:new O(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:f.meshphysical_vert,fragmentShader:f.meshphysical_frag},toon:{uniforms:B([a.common,a.aomap,a.lightmap,a.emissivemap,a.bumpmap,a.normalmap,a.displacementmap,a.gradientmap,a.fog,a.lights,{emissive:{value:new O(0)}}]),vertexShader:f.meshtoon_vert,fragmentShader:f.meshtoon_frag},matcap:{uniforms:B([a.common,a.bumpmap,a.normalmap,a.displacementmap,a.fog,{matcap:{value:null}}]),vertexShader:f.meshmatcap_vert,fragmentShader:f.meshmatcap_frag},points:{uniforms:B([a.points,a.fog]),vertexShader:f.points_vert,fragmentShader:f.points_frag},dashed:{uniforms:B([a.common,a.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:f.linedashed_vert,fragmentShader:f.linedashed_frag},depth:{uniforms:B([a.common,a.displacementmap]),vertexShader:f.depth_vert,fragmentShader:f.depth_frag},normal:{uniforms:B([a.common,a.bumpmap,a.normalmap,a.displacementmap,{opacity:{value:1}}]),vertexShader:f.meshnormal_vert,fragmentShader:f.meshnormal_frag},sprite:{uniforms:B([a.sprite,a.fog]),vertexShader:f.sprite_vert,fragmentShader:f.sprite_frag},background:{uniforms:{uvTransform:{value:new b},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:f.background_vert,fragmentShader:f.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new b}},vertexShader:f.backgroundCube_vert,fragmentShader:f.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:f.cube_vert,fragmentShader:f.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:f.equirect_vert,fragmentShader:f.equirect_frag},distanceRGBA:{uniforms:B([a.common,a.displacementmap,{referencePosition:{value:new ce},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:f.distanceRGBA_vert,fragmentShader:f.distanceRGBA_frag},shadow:{uniforms:B([a.lights,a.fog,{color:{value:new O(0)},opacity:{value:1}}]),vertexShader:f.shadow_vert,fragmentShader:f.shadow_frag}};G.physical={uniforms:B([G.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new b},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new b},clearcoatNormalScale:{value:new W(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new b},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new b},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new b},sheen:{value:0},sheenColor:{value:new O(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new b},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new b},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new b},transmissionSamplerSize:{value:new W},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new b},attenuationDistance:{value:0},attenuationColor:{value:new O(0)},specularColor:{value:new O(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new b},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new b},anisotropyVector:{value:new W},anisotropyMap:{value:null},anisotropyMapTransform:{value:new b}}]),vertexShader:f.meshphysical_vert,fragmentShader:f.meshphysical_frag};const Y={r:0,b:0,g:0},H=new Aa,ot=new Ea;function ct(e,t,c,i,x,u,o){const M=new O(0);let g=u===!0?0:1,l,r,v=null,A=0,T=null;function w(E){let S=E.isScene===!0?E.background:null;return S&&S.isTexture&&(S=(E.backgroundBlurriness>0?c:t).get(S)),S}function y(E){let S=!1;const s=w(E);s===null?N(M,g):s&&s.isColor&&(N(s,1),S=!0);const z=e.xr.getEnvironmentBlendMode();z==="additive"?i.buffers.color.setClear(0,0,0,1,o):z==="alpha-blend"&&i.buffers.color.setClear(0,0,0,0,o),(e.autoClear||S)&&(i.buffers.depth.setTest(!0),i.buffers.depth.setMask(!0),i.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))}function R(E,S){const s=w(S);s&&(s.isCubeTexture||s.mapping===ue)?(r===void 0&&(r=new re(new be(1,1,1),new ie({name:"BackgroundCubeMaterial",uniforms:le(G.backgroundCube.uniforms),vertexShader:G.backgroundCube.vertexShader,fragmentShader:G.backgroundCube.fragmentShader,side:me,depthTest:!1,depthWrite:!1,fog:!1})),r.geometry.deleteAttribute("normal"),r.geometry.deleteAttribute("uv"),r.onBeforeRender=function(z,X,P){this.matrixWorld.copyPosition(P.matrixWorld)},Object.defineProperty(r.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),x.update(r)),H.copy(S.backgroundRotation),H.x*=-1,H.y*=-1,H.z*=-1,s.isCubeTexture&&s.isRenderTargetTexture===!1&&(H.y*=-1,H.z*=-1),r.material.uniforms.envMap.value=s,r.material.uniforms.flipEnvMap.value=s.isCubeTexture&&s.isRenderTargetTexture===!1?-1:1,r.material.uniforms.backgroundBlurriness.value=S.backgroundBlurriness,r.material.uniforms.backgroundIntensity.value=S.backgroundIntensity,r.material.uniforms.backgroundRotation.value.setFromMatrix4(ot.makeRotationFromEuler(H)),r.material.toneMapped=ee.getTransfer(s.colorSpace)!==ae,(v!==s||A!==s.version||T!==e.toneMapping)&&(r.material.needsUpdate=!0,v=s,A=s.version,T=e.toneMapping),r.layers.enableAll(),E.unshift(r,r.geometry,r.material,0,0,null)):s&&s.isTexture&&(l===void 0&&(l=new re(new Sa(2,2),new ie({name:"BackgroundMaterial",uniforms:le(G.background.uniforms),vertexShader:G.background.vertexShader,fragmentShader:G.background.fragmentShader,side:pe,depthTest:!1,depthWrite:!1,fog:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),x.update(l)),l.material.uniforms.t2D.value=s,l.material.uniforms.backgroundIntensity.value=S.backgroundIntensity,l.material.toneMapped=ee.getTransfer(s.colorSpace)!==ae,s.matrixAutoUpdate===!0&&s.updateMatrix(),l.material.uniforms.uvTransform.value.copy(s.matrix),(v!==s||A!==s.version||T!==e.toneMapping)&&(l.material.needsUpdate=!0,v=s,A=s.version,T=e.toneMapping),l.layers.enableAll(),E.unshift(l,l.geometry,l.material,0,0,null))}function N(E,S){E.getRGB(Y,Se(e)),i.buffers.color.setClear(Y.r,Y.g,Y.b,S,o)}return{getClearColor:function(){return M},setClearColor:function(E,S=1){M.set(E),g=S,N(M,g)},getClearAlpha:function(){return g},setClearAlpha:function(E){g=E,N(M,g)},render:y,addToRenderList:R}}function ut(e,t){const c=e.getParameter(e.MAX_VERTEX_ATTRIBS),i={},x=A(null);let u=x,o=!1;function M(n,p,_,d,m){let k=!1;const L=v(d,_,p);u!==L&&(u=L,l(u.object)),k=T(n,d,_,m),k&&w(n,d,_,m),m!==null&&t.update(m,e.ELEMENT_ARRAY_BUFFER),(k||o)&&(o=!1,s(n,p,_,d),m!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(m).buffer))}function g(){return e.createVertexArray()}function l(n){return e.bindVertexArray(n)}function r(n){return e.deleteVertexArray(n)}function v(n,p,_){const d=_.wireframe===!0;let m=i[n.id];m===void 0&&(m={},i[n.id]=m);let k=m[p.id];k===void 0&&(k={},m[p.id]=k);let L=k[d];return L===void 0&&(L=A(g()),k[d]=L),L}function A(n){const p=[],_=[],d=[];for(let m=0;m<c;m++)p[m]=0,_[m]=0,d[m]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:p,enabledAttributes:_,attributeDivisors:d,object:n,attributes:{},index:null}}function T(n,p,_,d){const m=u.attributes,k=p.attributes;let L=0;const F=_.getAttributes();for(const h in F)if(F[h].location>=0){const C=m[h];let U=k[h];if(U===void 0&&(h==="instanceMatrix"&&n.instanceMatrix&&(U=n.instanceMatrix),h==="instanceColor"&&n.instanceColor&&(U=n.instanceColor)),C===void 0||C.attribute!==U||U&&C.data!==U.data)return!0;L++}return u.attributesNum!==L||u.index!==d}function w(n,p,_,d){const m={},k=p.attributes;let L=0;const F=_.getAttributes();for(const h in F)if(F[h].location>=0){let C=k[h];C===void 0&&(h==="instanceMatrix"&&n.instanceMatrix&&(C=n.instanceMatrix),h==="instanceColor"&&n.instanceColor&&(C=n.instanceColor));const U={};U.attribute=C,C&&C.data&&(U.data=C.data),m[h]=U,L++}u.attributes=m,u.attributesNum=L,u.index=d}function y(){const n=u.newAttributes;for(let p=0,_=n.length;p<_;p++)n[p]=0}function R(n){N(n,0)}function N(n,p){const _=u.newAttributes,d=u.enabledAttributes,m=u.attributeDivisors;_[n]=1,d[n]===0&&(e.enableVertexAttribArray(n),d[n]=1),m[n]!==p&&(e.vertexAttribDivisor(n,p),m[n]=p)}function E(){const n=u.newAttributes,p=u.enabledAttributes;for(let _=0,d=p.length;_<d;_++)p[_]!==n[_]&&(e.disableVertexAttribArray(_),p[_]=0)}function S(n,p,_,d,m,k,L){L===!0?e.vertexAttribIPointer(n,p,_,m,k):e.vertexAttribPointer(n,p,_,d,m,k)}function s(n,p,_,d){y();const m=d.attributes,k=_.getAttributes(),L=p.defaultAttributeValues;for(const F in k){const h=k[F];if(h.location>=0){let I=m[F];if(I===void 0&&(F==="instanceMatrix"&&n.instanceMatrix&&(I=n.instanceMatrix),F==="instanceColor"&&n.instanceColor&&(I=n.instanceColor)),I!==void 0){const C=I.normalized,U=I.itemSize,$=t.get(I);if($===void 0)continue;const J=$.buffer,q=$.type,Z=$.bytesPerElement,Q=q===e.INT||q===e.UNSIGNED_INT||I.gpuType===_e;if(I.isInterleavedBufferAttribute){const D=I.data,se=D.stride,oe=I.offset;if(D.isInstancedInterleavedBuffer){for(let V=0;V<h.locationSize;V++)N(h.location+V,D.meshPerAttribute);n.isInstancedMesh!==!0&&d._maxInstanceCount===void 0&&(d._maxInstanceCount=D.meshPerAttribute*D.count)}else for(let V=0;V<h.locationSize;V++)R(h.location+V);e.bindBuffer(e.ARRAY_BUFFER,J);for(let V=0;V<h.locationSize;V++)S(h.location+V,U/h.locationSize,q,C,se*Z,(oe+U/h.locationSize*V)*Z,Q)}else{if(I.isInstancedBufferAttribute){for(let D=0;D<h.locationSize;D++)N(h.location+D,I.meshPerAttribute);n.isInstancedMesh!==!0&&d._maxInstanceCount===void 0&&(d._maxInstanceCount=I.meshPerAttribute*I.count)}else for(let D=0;D<h.locationSize;D++)R(h.location+D);e.bindBuffer(e.ARRAY_BUFFER,J);for(let D=0;D<h.locationSize;D++)S(h.location+D,U/h.locationSize,q,C,U*Z,U/h.locationSize*D*Z,Q)}}else if(L!==void 0){const C=L[F];if(C!==void 0)switch(C.length){case 2:e.vertexAttrib2fv(h.location,C);break;case 3:e.vertexAttrib3fv(h.location,C);break;case 4:e.vertexAttrib4fv(h.location,C);break;default:e.vertexAttrib1fv(h.location,C)}}}}E()}function z(){j();for(const n in i){const p=i[n];for(const _ in p){const d=p[_];for(const m in d)r(d[m].object),delete d[m];delete p[_]}delete i[n]}}function X(n){if(i[n.id]===void 0)return;const p=i[n.id];for(const _ in p){const d=p[_];for(const m in d)r(d[m].object),delete d[m];delete p[_]}delete i[n.id]}function P(n){for(const p in i){const _=i[p];if(_[n.id]===void 0)continue;const d=_[n.id];for(const m in d)r(d[m].object),delete d[m];delete _[n.id]}}function j(){K(),o=!0,u!==x&&(u=x,l(u.object))}function K(){x.geometry=null,x.program=null,x.wireframe=!1}return{setup:M,reset:j,resetDefaultState:K,dispose:z,releaseStatesOfGeometry:X,releaseStatesOfProgram:P,initAttributes:y,enableAttribute:R,disableUnusedAttributes:E}}function mt(e,t,c){let i;function x(l){i=l}function u(l,r){e.drawArrays(i,l,r),c.update(r,i,1)}function o(l,r,v){v!==0&&(e.drawArraysInstanced(i,l,r,v),c.update(r,i,v))}function M(l,r,v){if(v===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,l,0,r,0,v);let T=0;for(let w=0;w<v;w++)T+=r[w];c.update(T,i,1)}function g(l,r,v,A){if(v===0)return;const T=t.get("WEBGL_multi_draw");if(T===null)for(let w=0;w<l.length;w++)o(l[w],r[w],A[w]);else{T.multiDrawArraysInstancedWEBGL(i,l,0,r,0,A,0,v);let w=0;for(let y=0;y<v;y++)w+=r[y];for(let y=0;y<A.length;y++)c.update(w,i,A[y])}}this.setMode=x,this.render=u,this.renderInstances=o,this.renderMultiDraw=M,this.renderMultiDrawInstances=g}function pt(e,t,c,i){let x;function u(){if(x!==void 0)return x;if(t.has("EXT_texture_filter_anisotropic")===!0){const P=t.get("EXT_texture_filter_anisotropic");x=e.getParameter(P.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else x=0;return x}function o(P){return!(P!==ve&&i.convert(P)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT))}function M(P){const j=P===de&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(P!==fe&&i.convert(P)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE)&&P!==ge&&!j)}function g(P){if(P==="highp"){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return"highp";P="mediump"}return P==="mediump"&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let l=c.precision!==void 0?c.precision:"highp";const r=g(l);r!==l&&(console.warn("THREE.WebGLRenderer:",l,"not supported, using",r,"instead."),l=r);const v=c.logarithmicDepthBuffer===!0,A=c.reverseDepthBuffer===!0&&t.has("EXT_clip_control");if(A===!0){const P=t.get("EXT_clip_control");P.clipControlEXT(P.LOWER_LEFT_EXT,P.ZERO_TO_ONE_EXT)}const T=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),w=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),y=e.getParameter(e.MAX_TEXTURE_SIZE),R=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),N=e.getParameter(e.MAX_VERTEX_ATTRIBS),E=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),S=e.getParameter(e.MAX_VARYING_VECTORS),s=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),z=w>0,X=e.getParameter(e.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:u,getMaxPrecision:g,textureFormatReadable:o,textureTypeReadable:M,precision:l,logarithmicDepthBuffer:v,reverseDepthBuffer:A,maxTextures:T,maxVertexTextures:w,maxTextureSize:y,maxCubemapSize:R,maxAttributes:N,maxVertexUniforms:E,maxVaryings:S,maxFragmentUniforms:s,vertexTextures:z,maxSamples:X}}function _t(e){const t=this;let c=null,i=0,x=!1,u=!1;const o=new Ma,M=new b,g={value:null,needsUpdate:!1};this.uniform=g,this.numPlanes=0,this.numIntersection=0,this.init=function(v,A){const T=v.length!==0||A||i!==0||x;return x=A,i=v.length,T},this.beginShadows=function(){u=!0,r(null)},this.endShadows=function(){u=!1},this.setGlobalState=function(v,A){c=r(v,A,0)},this.setState=function(v,A,T){const w=v.clippingPlanes,y=v.clipIntersection,R=v.clipShadows,N=e.get(v);if(!x||w===null||w.length===0||u&&!R)u?r(null):l();else{const E=u?0:i,S=E*4;let s=N.clippingState||null;g.value=s,s=r(w,A,S,T);for(let z=0;z!==S;++z)s[z]=c[z];N.clippingState=s,this.numIntersection=y?this.numPlanes:0,this.numPlanes+=E}};function l(){g.value!==c&&(g.value=c,g.needsUpdate=i>0),t.numPlanes=i,t.numIntersection=0}function r(v,A,T,w){const y=v!==null?v.length:0;let R=null;if(y!==0){if(R=g.value,w!==!0||R===null){const N=T+y*4,E=A.matrixWorldInverse;M.getNormalMatrix(E),(R===null||R.length<N)&&(R=new Float32Array(N));for(let S=0,s=T;S!==y;++S,s+=4)o.copy(v[S]).applyMatrix4(E,M),o.normal.toArray(R,s),R[s+3]=o.constant}g.value=R,g.needsUpdate=!0}return t.numPlanes=y,t.numIntersection=0,R}}function dt(e){let t=new WeakMap;function c(o,M){return M===ne?o.mapping=he:M===te&&(o.mapping=xe),o}function i(o){if(o&&o.isTexture){const M=o.mapping;if(M===ne||M===te)if(t.has(o)){const g=t.get(o).texture;return c(g,o.mapping)}else{const g=o.image;if(g&&g.height>0){const l=new wa(g.height);return l.fromEquirectangularTexture(e,o),t.set(o,l),o.addEventListener("dispose",x),c(l.texture,o.mapping)}else return null}}return o}function x(o){const M=o.target;M.removeEventListener("dispose",x);const g=t.get(M);g!==void 0&&(t.delete(M),g.dispose())}function u(){t=new WeakMap}return{get:i,dispose:u}}class ft extends Me{constructor(t=-1,c=1,i=1,x=-1,u=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=c,this.top=i,this.bottom=x,this.near=u,this.far=o,this.updateProjectionMatrix()}copy(t,c){return super.copy(t,c),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,c,i,x,u,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=c,this.view.offsetX=i,this.view.offsetY=x,this.view.width=u,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=(this.right-this.left)/(2*this.zoom),c=(this.top-this.bottom)/(2*this.zoom),i=(this.right+this.left)/2,x=(this.top+this.bottom)/2;let u=i-t,o=i+t,M=x+c,g=x-c;if(this.view!==null&&this.view.enabled){const l=(this.right-this.left)/this.view.fullWidth/this.zoom,r=(this.top-this.bottom)/this.view.fullHeight/this.zoom;u+=l*this.view.offsetX,o=u+l*this.view.width,M-=r*this.view.offsetY,g=M-r*this.view.height}this.projectionMatrix.makeOrthographic(u,o,M,g,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const c=super.toJSON(t);return c.object.zoom=this.zoom,c.object.left=this.left,c.object.right=this.right,c.object.top=this.top,c.object.bottom=this.bottom,c.object.near=this.near,c.object.far=this.far,this.view!==null&&(c.object.view=Object.assign({},this.view)),c}}export{ft as O,f as S,a as U,pt as W,G as a,dt as b,ut as c,_t as d,ct as e,mt as f};
