import { inject } from '@angular/core';
import { RedirectCommand, Router, type CanActivateFn } from '@angular/router';
import { PlatformService } from './platform.service';

export const billingForbiddenPath = 'acces-refuse';

export const billingAccessGuard: CanActivateFn = async () => {
	const router = inject(Router);
	const platform = await inject(PlatformService).whenReady();
	if (platform.session.hasAccess('billing.read')) {
		return true;
	}
	return new RedirectCommand(router.parseUrl(`/${billingForbiddenPath}`), { skipLocationChange: true });
};
