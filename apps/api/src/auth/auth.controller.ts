import { Controller, Post, Body, Get, UseGuards, Res, Req } from '@nestjs/common';
import type { Response, Request } from 'express';
import { REFRESH_COOKIE, REFRESH_MAX_AGE_MS, refreshCookieOptions } from './refresh-cookie';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from '../common/dto/login.dto';
import { Public } from './public.decorator';
import { CurrentUser } from './current-user.decorator';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { Throttle } from '@nestjs/throttler';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('login')
  @ApiOperation({ summary: 'Iniciar sesión web' })
  async login(@Body() dto: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const tokens = await this.authService.login(dto);

    // Guardamos el refresh token en una cookie httpOnly
    res.cookie(REFRESH_COOKIE, tokens.refreshToken, { ...refreshCookieOptions(req), maxAge: REFRESH_MAX_AGE_MS });

    return {
      accessToken: tokens.accessToken,
      user: tokens.user,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cerrar sesión' })
  async logout(@CurrentUser('id') userId: string, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.authService.logout(userId);
    // Para borrarla, el navegador exige los mismos atributos con los que se creó.
    res.clearCookie(REFRESH_COOKIE, refreshCookieOptions(req));
    return { success: true };
  }

  @Public()
  @Post('refresh')
  @ApiOperation({ summary: 'Renovar access token' })
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const refreshToken = req.cookies?.[REFRESH_COOKIE];
    if (!refreshToken) {
      return { success: false };
    }
    
    // El userId se extrae del refresh token JWT (lo decodificamos aquí de forma simple)
    try {
      const decoded = JSON.parse(Buffer.from(refreshToken.split('.')[1], 'base64').toString());
      const tokens = await this.authService.refreshTokens(decoded.sub, refreshToken);
      res.cookie(REFRESH_COOKIE, tokens.refreshToken, { ...refreshCookieOptions(req), maxAge: REFRESH_MAX_AGE_MS });
      return { accessToken: tokens.accessToken };
    } catch (e) {
      return { success: false };
    }
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obtener datos del usuario actual' })
  async me(@CurrentUser() user: any) {
    return { data: user };
  }
}