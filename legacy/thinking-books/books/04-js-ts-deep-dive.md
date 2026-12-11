# JavaScript & TypeScript Deep Dive / JS/TS 深入
# lang: zh-en

---

## 第1页 | Promise 并发控制

你知道 Promise 有 4 种并发方法吗？

```javascript
// 1. Promise.all — 全部成功才成功
const [users, posts] = await Promise.all([
  fetchUsers(),
  fetchPosts()
]);
// 一个失败全部失败！

// 2. Promise.allSettled — 无论成败都返回
const results = await Promise.allSettled([
  fetchUsers(),    // 可能失败
  fetchPosts()     // 可能成功
]);
results.forEach(r => {
  if (r.status === 'fulfilled') console.log(r.value);
  if (r.status === 'rejected') console.log(r.reason);
});

// 3. Promise.race — 最快的那个（成功或失败）
const fastest = await Promise.race([
  fetch(primaryAPI),
  fetch(backupAPI)
]);

// 4. Promise.any — 最快成功的那个
const firstSuccess = await Promise.any([
  fetch(api1),  // 可能慢
  fetch(api2),  // 可能失败
  fetch(api3)   // 可能最快成功
]);
// 全部失败才抛 AggregateError
```

**English:**
Promise.all (all succeed), allSettled (all complete),
race (fastest wins), any (first success wins).
Choose the right one for your concurrency pattern.

---

## 第2页 | TypeScript 的 Utility Types

TS 内置了很多实用类型，少写很多重复代码。

```typescript
interface User {
  id: number;
  name: string;
  email: string;
  avatar: string;
  role: 'admin' | 'user';
}

// Partial — 所有属性变可选
type UpdateUser = Partial<User>;
// { id?: number; name?: string; ... }

// Pick — 只取某些属性
type UserPreview = Pick<User, 'id' | 'name'>;
// { id: number; name: string }

// Omit — 排除某些属性
type CreateUser = Omit<User, 'id'>;
// 没有 id 的 User

// Record — 键值对映射
type UserRoles = Record<string, User['role']>;
// { [key: string]: 'admin' | 'user' }

// ReturnType — 提取函数返回类型
type ApiResponse = ReturnType<typeof fetchUser>;

// Extract / Exclude — 联合类型过滤
type AdminRole = Extract<User['role'], 'admin'>;
type NonAdmin = Exclude<User['role'], 'admin'>;
```

**English:**
Partial, Pick, Omit, Record, ReturnType,
Extract, Exclude — master these utility types
and you'll write much less boilerplate.

---

## 第3页 | 现代 JS 的隐藏宝石

这些 ES2022-2024 新特性你用了吗？

```javascript
// 1. structuredClone — 深拷贝（ES2022）
const deep = structuredClone(original);
// 支持 Date, Map, Set, ArrayBuffer 等！

// 2. Array.at() — 负数索引（ES2022）
[1,2,3].at(-1)   // 3

// 3. Object.hasOwn() — 代替 hasOwnProperty
Object.hasOwn(obj, 'key')  // 更安全

// 4. Error cause — 错误链（ES2022）
try { fetchData(); }
catch (e) {
  throw new Error('加载失败', { cause: e });
}

// 5. Array.findLast() — 从后往前找（ES2023）
[1,2,3,4,5].findLast(n => n < 4)  // 3

// 6. Array toSorted/toReversed — 不修改原数组
const sorted = arr.toSorted();     // 新数组
const reversed = arr.toReversed(); // 新数组
// 原来的 sort() 和 reverse() 会修改原数组！

// 7. Object.groupBy() — 分组（ES2024）
Object.groupBy(people, p => p.age >= 18
  ? 'adult' : 'minor')
```

**English:**
Modern JS: structuredClone for deep copy,
Array.at(-1), Error cause chains,
toSorted/toReversed (immutable), Object.groupBy.

---

## 第4页 | async/await 错误处理模式

```javascript
// ❌ 糟糕：try/catch 包一大坨
async function loadPage() {
  try {
    const user = await fetchUser();
    const posts = await fetchPosts(user.id);
    const comments = await fetchComments(posts);
    return { user, posts, comments };
  } catch (e) {
    // 哪个请求失败了？不知道...
    console.error(e);
  }
}

// ✅ 更好：Go 风格的错误处理
async function safeAsync(promise) {
  try {
    const data = await promise;
    return [data, null];
  } catch (error) {
    return [null, error];
  }
}

// 用法
const [user, userErr] = await safeAsync(fetchUser());
if (userErr) return handleUserError(userErr);

const [posts, postsErr] = await safeAsync(
  fetchPosts(user.id)
);
if (postsErr) return handlePostsError(postsErr);

// ✅ 也可以用 Promise 的 catch
const user = await fetchUser()
  .catch(e => { throw new Error('获取用户失败', {cause: e}) });
```

**English:**
Avoid giant try/catch blocks. Use Go-style
[data, error] tuples or per-promise .catch()
for precise error handling in async code.

---

## 第5页 | TypeScript 高级模式

```typescript
// 1. Discriminated Union（标签联合）
type Shape =
  | { kind: 'circle'; radius: number }
  | { kind: 'rect'; width: number; height: number }

function area(s: Shape): number {
  switch (s.kind) {
    case 'circle': return Math.PI * s.radius ** 2;
    case 'rect': return s.width * s.height;
    // TS 知道所有 case 都处理了！
  }
}

// 2. Template Literal Types
type EventName = `on${Capitalize<'click'|'focus'>}`;
// "onClick" | "onFocus"

// 3. Conditional Types
type IsString<T> = T extends string ? true : false;

// 4. Mapped Types — 批量转换
type Readonly<T> = {
  readonly [K in keyof T]: T[K];
};
type Optional<T> = {
  [K in keyof T]?: T[K];
};

// 5. infer — 提取类型
type UnwrapPromise<T> =
  T extends Promise<infer U> ? U : T;
type Result = UnwrapPromise<Promise<string>>;
// string
```

**English:**
Advanced TS: discriminated unions for type-safe
switches, template literal types, conditional
types with infer, and mapped types for
bulk transformations.
