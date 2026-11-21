float magicHash( vec2 point ) {
	return fract( sin( dot( point, vec2( 91.7, 243.5 ) ) ) * 47453.5453 );
}

vec4 applyCustomShader( vec4 color, vec2 uv ) {
	vec2 centered = uv - 0.5;
	float radius = length( centered );
	float angle = atan( centered.y, centered.x );
	float edgeDistance = min( min( uv.x, 1.0 - uv.x ), min( uv.y, 1.0 - uv.y ) );
	float edge = 1.0 - smoothstep( 0.012, 0.12, edgeDistance );
	float spiral = sin( angle * 7.0 - radius * 35.0 + u_localTime * 4.0 ) * 0.5 + 0.5;
	vec2 sparkleCell = floor( uv * 18.0 );
	float sparkleSeed = magicHash( sparkleCell );
	float sparkle = step( 0.91, sparkleSeed ) * pow( max( 0.0, sin( u_localTime * 5.0 + sparkleSeed * 18.0 ) ), 10.0 );
	float aura = edge * ( 0.42 + spiral * 0.58 );
	vec3 violet = mix( vec3( 0.2, 0.02, 0.75 ), vec3( 1.0, 0.2, 0.95 ), spiral );

	color.rgb += violet * aura * 0.72 + vec3( 1.0, 0.78, 1.0 ) * sparkle * 0.7;
	color.a = max( color.a, max( aura * 0.78, sparkle ) );
	return color;
}
