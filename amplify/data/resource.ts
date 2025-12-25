import { a, defineData, type ClientSchema } from "@aws-amplify/backend";

const schema = a.schema({
  MenuCategory: a
    .model({
      name: a.string().required(),
      sortOrder: a.integer().required(),
      isActive: a.boolean().required(),
    })
    .authorization((allow) => [
      // DEMO MODE: wide open. Lock this down later.
      allow.publicApiKey(),
    ]),

  MenuItem: a
    .model({
      categoryId: a.string().required(),
      name: a.string().required(),
      description: a.string(),
      priceCents: a.integer().required(),
      isAvailable: a.boolean().required(),
      isActive: a.boolean().required(),
      sortOrder: a.integer().required(),
      imageUrl: a.string(),
    })
    .authorization((allow) => [
      // DEMO MODE: wide open. Lock this down later.
      allow.publicApiKey(),
    ]),

    Order: a
    .model({
      // Demo: keep it simple. We’ll normalize later (OrderItem table, users, etc.)
      totalCents: a.integer().required(),
      currency: a.string().required(), // "USD"
      status: a.string().required(),   // "CREATED" | "SUBMITTED" | "CANCELLED"
      itemsJson: a.string(), // JSON string of cart line items
      createdAtIso: a.string(), // new Date().toISOString()
    })
    .authorization((allow) => [
      // DEMO MODE: wide open. We’ll lock this down later.
      allow.publicApiKey(),
    ]),

});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    // DEMO MODE: keep it simple.
    defaultAuthorizationMode: "apiKey",
  },
});
