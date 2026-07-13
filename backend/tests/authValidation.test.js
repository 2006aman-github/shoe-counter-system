const { createUserSchema } = require("../src/validation/authValidation");

describe("createUserSchema", () => {
  it("preserves assignedCounter in the validated body", () => {
    const payload = {
      username: "staff1",
      displayName: "Staff One",
      password: "Password123",
      role: "staff",
      assignedCounter: "507f1f77bcf86cd799439011",
    };

    const result = createUserSchema.body(payload);

    expect(result.errors).toHaveLength(0);
    expect(result.value.assignedCounter).toBe(payload.assignedCounter);
  });
});
