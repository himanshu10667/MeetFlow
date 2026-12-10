const IS_PROD = import.meta.env.PROD;

const server = IS_PROD
    ? window.location.origin
    : `http://${window.location.hostname}:8080`;

export { IS_PROD, server };
