uniform vec3 u_blinkColor;
uniform float u_blinkOpacity;
uniform float u_blinkSpeed;

vec4 applyBlinkShader(vec4 color, vec2 uv, float localTime) {
	float pulse = sin( localTime * u_blinkSpeed * 6.28318530718 ) * 0.5 + 0.5;
	float amount = pulse * clamp( u_blinkOpacity, 0.0, 1.0 ) * color.a;
	return vec4( mix( color.rgb, u_blinkColor, amount ), color.a );
}
