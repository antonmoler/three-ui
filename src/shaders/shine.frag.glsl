uniform vec3 u_shineColor;
uniform float u_shineOpacity;
uniform float u_shineWidth;
uniform float u_shineAngle;
uniform float u_shineSpeed;

vec4 applyShineShader(vec4 color, vec2 uv, float localTime) {
	float stripeWidth = max( u_shineWidth, 0.001 );
	float travel = mod( localTime * max( u_shineSpeed, 0.001 ), 1.0 + stripeWidth * 4.0 );
	float centerX = 1.0 + stripeWidth * 2.0 - travel;
	float tilt = ( uv.y - 0.5 ) * tan( radians( u_shineAngle ) );
	float stripeDistance = abs( uv.x - centerX - tilt );
	float shine = 1.0 - smoothstep( stripeWidth * 0.18, stripeWidth * 0.5, stripeDistance );
	float amount = shine * clamp( u_shineOpacity, 0.0, 1.0 ) * color.a;
	return vec4( mix( color.rgb, u_shineColor, amount ), color.a );
}
