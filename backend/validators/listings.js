const Joi = require('joi');

const listingCreate = Joi.object({
  title: Joi.string().required(),
  description: Joi.string().optional().allow(''),
  category: Joi.string().optional().allow(''),
  price: Joi.number().required(),
  location: Joi.string().optional().allow(''),
  images: Joi.array().items(Joi.string().uri()).optional()
});

module.exports = { listingCreate };
