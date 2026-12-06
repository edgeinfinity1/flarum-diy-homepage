<?php

use Flarum\Http\RouteCollection;
use Flarum\Http\RouteCollectionUrlGenerator;
use Flarum\Http\UrlGenerator;

return new class extends UrlGenerator {
    public function __construct()
    {
        $this->routes['forum'] = new RouteCollectionUrlGenerator('https://example.test/forum', new RouteCollection());
    }
};
