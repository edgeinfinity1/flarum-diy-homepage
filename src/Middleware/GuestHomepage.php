<?php

namespace EdgeInfinity\DiyHomepage\Middleware;

use EdgeInfinity\DiyHomepage\Content\Home;
use Flarum\Http\RequestUtil;
use EdgeInfinity\DiyHomepage\HomeMode;
use Flarum\Forum\Content\Index;
use Flarum\Http\RouteHandlerFactory;
use Flarum\Http\UrlGenerator;
use Flarum\Settings\SettingsRepositoryInterface;
use Laminas\Diactoros\Response\RedirectResponse;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Server\MiddlewareInterface;
use Psr\Http\Server\RequestHandlerInterface;

class GuestHomepage implements MiddlewareInterface
{
    public function __construct(private SettingsRepositoryInterface $settings, private RouteHandlerFactory $factory, private UrlGenerator $url)
    {
    }

    public function process(ServerRequestInterface $request, RequestHandlerInterface $handler): ResponseInterface
    {
        $route = $request->getAttribute('routeName');
        if (!in_array($route, ['default', 'diy-homepage'], true)) return $handler->handle($request);

        $usesHome = HomeMode::usesHome($this->settings, RequestUtil::getActor($request)->isGuest());
        if ($route === 'diy-homepage' && $usesHome) {
            $query = $request->getUri()->getQuery();
            $root = $this->url->to('forum')->path('').($query === '' ? '' : '?'.$query);
            // Keep maintenance and response middleware in the request path.
            $request = $request->withAttribute('routeHandler', static fn () => new RedirectResponse(
                $root, 302, ['Cache-Control' => 'private, no-store', 'Vary' => 'Cookie']
            ));
        } elseif ($route === 'default' && $usesHome) {
            $request = $request
                ->withAttribute('routeName', 'diy-homepage')
                ->withAttribute('routeHandler', $this->factory->toForum(Home::class))
                ->withAttribute('routeParameters', []);
        } elseif ($route === 'default' && $this->settings->get('default_route') === '/home') {
            $request = $request->withAttribute('routeName', 'index')
                ->withAttribute('routeHandler', $this->factory->toForum(Index::class))
                ->withAttribute('routeParameters', []);
        }

        return $handler->handle($request);
    }
}
