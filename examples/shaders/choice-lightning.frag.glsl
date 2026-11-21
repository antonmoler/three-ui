float lightningHash( vec2 point ) {
	return fract( sin( dot( point, vec2( 41.3, 289.1 ) ) ) * 45758.5453 );
}

vec4 applyCustomShader( vec4 color, vec2 uv ) {
	vec2 centered = uv - 0.5;
	float edgeDistance = min( min( uv.x, 1.0 - uv.x ), min( uv.y, 1.0 - uv.y ) );
	float edge = 1.0 - smoothstep( 0.018, 0.105, edgeDistance );
	float sweep = uv.x * 11.0 + uv.y * 7.0 - u_localTime * 8.0;
	float branch = abs( sin( sweep + sin( uv.y * 31.0 + u_localTime * 5.0 ) * 1.6 ) );
	float bolt = pow( 1.0 - branch, 18.0 ) * edge;
	float flicker = step( 0.48, lightningHash( floor( vec2( u_localTime * 14.0, 2.0 ) ) ) );
	float flash = bolt * ( 0.65 + flicker * 0.75 );
	float core = ( 1.0 - smoothstep( 0.0, 0.035, abs( length( centered ) - 0.46 ) ) ) * 0.18;
	vec3 electric = mix( vec3( 0.12, 0.38, 1.0 ), vec3( 0.88, 0.98, 1.0 ), flash );

	color.rgb += electric * ( flash * 1.25 + core * edge );
	color.a = max( color.a, ( flash + core * edge ) * 0.95 );
	return color;
}
