# Coding style

Apply these rules throughout the template, including the API, frontend, scripts, and tests.

## Readability

- Prioritize clear, easy-to-follow code over brevity. Use descriptive names and avoid clever shortcuts.
- Give independent business rules separate guard clauses. When a condition mixes `&&` and `||`, split it into clear steps or name the conditions so the intent is obvious.
- Avoid nested ternaries and short-circuit expressions that perform actions. Use explicit control flow.

## Always use braces

- Always use braces `{}` for every conditional branch and loop, even when the body is a single `return`, `throw`, or other statement.
- Always use block bodies `{}` for functions, including arrow functions and inline callbacks. Use an explicit `return` when returning a value.

## Examples

Keep the account status check separate from the rule for verification emails.

```ts
if (!user?.isActive) {
	return;
}

if (kind === 'verify' && user.emailVerified) {
	return;
}
```

Use braces and an explicit return even for a short callback.

```ts
const usernames = users.map((user) => {
	return user.username;
});
```
