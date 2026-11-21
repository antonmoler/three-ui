float fireHash( vec2 point ) {
	return fract( sin( dot( point, vec2( 127.1, 311.7 ) ) ) * 43758.5453 );
}

float fireNoise( vec2 point ) {
	vec2 cell = floor( point );
	vec2 local = fract( point );
	local = local * local * ( 3.0 - 2.0 * local );
	return mix(
		mix( fireHash( cell ), fireHash( cell + vec2( 1.0, 0.0 ) ), local.x ),
		mix( fireHash( cell + vec2( 0.0, 1.0 ) ), fireHash( cell + vec2( 1.0, 1.0 ) ), local.x ),
		local.y
	);
}

vec4 applyCustomShader( vec4 color, vec2 uv ) {
	float edgeDistance = min( min( uv.x, 1.0 - uv.x ), min( uv.y, 1.0 - uv.y ) );
	float edge = 1.0 - smoothstep( 0.015, 0.14, edgeDistance );
	float turbulence = fireNoise( vec2( uv.x * 13.0, uv.y * 9.0 - u_localTime * 4.2 ) );
	float tongues = smoothstep( 0.28, 0.92, turbulence + edge * 0.58 );
	float pulse = 0.82 + 0.18 * sin( u_localTime * 9.0 + uv.x * 18.0 );
	float heat = edge * tongues * pulse;
	vec3 fire = mix( vec3( 1.0, 0.08, 0.01 ), vec3( 1.0, 0.92, 0.18 ), heat );

	color.rgb += fire * heat * 0.9;
	color.a = max( color.a, heat * 0.9 );
	return color;
}
