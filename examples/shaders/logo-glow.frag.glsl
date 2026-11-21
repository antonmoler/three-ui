vec4 applyCustomShader(vec4 color, vec2 uv) {
	float pulse = sin( u_time * 2.0 ) * 0.5 + 0.5;
	float verticalFade = smoothstep( 0.0, 0.35, uv.y );
	vec3 glowColor = vec3( 0.55, 0.85, 1.0 );
	float strength = pulse * u_glowStrength * verticalFade * color.a;

	return vec4( mix( color.rgb, glowColor, strength ), color.a );
}
