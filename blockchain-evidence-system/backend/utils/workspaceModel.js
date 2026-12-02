const { getDatabase } = require('./databaseContext');

function workspaceModel(original) {
  function resolve() {
    const connection = getDatabase();

    if (!connection) {
      if (process.env.DEMO_MODE === 'true') {
        throw new Error('Workspace context required');
      }

      return original;
    }

    const model = connection.models[original.modelName];

    if (!model) {
      throw new Error('Workspace model unavailable');
    }

    return model;
  }

  return new Proxy(original, {
    get(target, property) {
      const model = resolve();
      const value = Reflect.get(model, property, model);

      return typeof value === 'function'
        ? value.bind(model)
        : value;
    },

    construct(target, args) {
      return Reflect.construct(resolve(), args);
    },

    apply(target, thisArg, args) {
      return Reflect.apply(resolve(), thisArg, args);
    }
  });
}

module.exports = workspaceModel;
