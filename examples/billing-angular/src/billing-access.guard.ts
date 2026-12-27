import { inject } from '@angular/core';
import { RedirectCommand, Router, type CanActivateFn } from '@angular/router';
import { injectPlatform } from 'frontweave/angular';

export const billingForbiddenPath = 'acces-refuse';

export const billingAccessGuard: CanActivateFn = () => {
	const platform = injectPlatform();
	const router = inject(Router);
	if (platform.session.hasAccess('billing.read')) {
		return true;
	}
	return new RedirectCommand(router.parseUrl(`/${billingForbiddenPath}`), { skipLocationChange: true });
};
