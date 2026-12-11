# Python Secrets / Python 隐藏技巧
# lang: zh-en

---

## 第1页 | 你不知道的 f-string

f-string 不只是 f"Hello {name}"。

**1. 调试模式 (Python 3.8+)**
```python
x = 42
print(f"{x = }")        # x = 42
print(f"{x * 2 = }")    # x * 2 = 84
```

**2. 数字格式化**
```python
n = 1234567.89
f"{n:,.2f}"       # '1,234,567.89'  千分位
f"{n:.0f}"        # '1234568'       无小数
f"{0.756:.1%}"    # '75.6%'         百分比
f"{255:#x}"       # '0xff'          十六进制
f"{7:#b}"         # '0b111'         二进制
```

**3. 对齐和填充**
```python
s = "hi"
f"{s:>10}"    # '        hi'  右对齐
f"{s:^10}"    # '    hi    '  居中
f"{s:*^10}"   # '****hi****'  用*填充居中
```

**English:**
f-strings are way more powerful than you think:
debug mode with `=`, number formatting with
`:,.2f`, alignment with `>`, `^`, `<`.

---

## 第2页 | 用 dataclass 代替 __init__

还在手写 `__init__`？试试 dataclass：

```python
from dataclasses import dataclass, field

@dataclass
class Player:
    name: str
    level: int = 1
    hp: int = 100
    inventory: list = field(default_factory=list)

    @property
    def is_alive(self):
        return self.hp > 0

# 自动生成 __init__, __repr__, __eq__
p = Player("Alice", level=5)
print(p)  # Player(name='Alice', level=5, hp=100, inventory=[])
```

**进阶用法：**
```python
@dataclass(frozen=True)   # 不可变，可以做字典 key
@dataclass(order=True)    # 自动生成比较方法
@dataclass(slots=True)    # Python 3.10+，省内存
```

**English:**
`@dataclass` auto-generates __init__, __repr__,
__eq__ and more. Use frozen=True for immutable
objects, slots=True for memory efficiency.

---

## 第3页 | Context Manager 的魔法

`with` 语句不只是用来开文件的。

**自定义 context manager：**
```python
from contextlib import contextmanager
import time

@contextmanager
def timer(label=""):
    start = time.perf_counter()
    yield
    elapsed = time.perf_counter() - start
    print(f"{label}: {elapsed:.3f}s")

with timer("数据加载"):
    data = load_big_file()
# 输出: 数据加载: 2.341s
```

**临时修改状态：**
```python
@contextmanager
def temporary_env(key, value):
    old = os.environ.get(key)
    os.environ[key] = value
    yield
    if old is None:
        del os.environ[key]
    else:
        os.environ[key] = old

with temporary_env("DEBUG", "1"):
    run_debug_code()
# 退出后环境变量自动恢复
```

**English:**
Context managers aren't just for files.
Use @contextmanager to create your own —
perfect for timing, temp state, resource cleanup.

---

## 第4页 | itertools：循环的瑞士军刀

```python
from itertools import (
    chain, islice, groupby,
    combinations, product, accumulate
)

# chain：连接多个可迭代对象
list(chain([1,2], [3,4], [5]))
# [1, 2, 3, 4, 5]

# islice：惰性切片（不创建新列表）
list(islice(range(1000000), 5, 10))
# [5, 6, 7, 8, 9]

# groupby：分组（数据需要先排序！）
data = [("A", 1), ("A", 2), ("B", 3)]
for key, group in groupby(data, key=lambda x: x[0]):
    print(key, list(group))
# A [('A', 1), ('A', 2)]
# B [('B', 3)]

# combinations：组合
list(combinations("ABCD", 2))
# [('A','B'), ('A','C'), ('A','D'),
#  ('B','C'), ('B','D'), ('C','D')]

# product：笛卡尔积（代替嵌套循环）
list(product([1,2], ['a','b']))
# [(1,'a'), (1,'b'), (2,'a'), (2,'b')]
```

**English:**
itertools is Python's Swiss Army knife for loops.
chain, islice, groupby, combinations, product —
replace nested loops with elegant one-liners.

---

## 第5页 | Type Hints 实战

类型提示不只是装饰，它能帮你抓 bug。

```python
from typing import TypeVar, Protocol

# 基础
def greet(name: str, times: int = 1) -> str:
    return (f"Hello {name}! ") * times

# 容器
def first(items: list[int]) -> int | None:
    return items[0] if items else None

# TypeVar（泛型）
T = TypeVar('T')
def first_of(items: list[T]) -> T | None:
    return items[0] if items else None

# Protocol（鸭子类型的类型提示）
class Drawable(Protocol):
    def draw(self) -> None: ...

def render(obj: Drawable) -> None:
    obj.draw()  # 任何有 draw() 方法的对象都行
```

**工具链：**
```bash
pip install mypy
mypy your_code.py      # 静态类型检查
# 或者用 pyright（更快）
pip install pyright
pyright your_code.py
```

**English:**
Type hints + mypy/pyright catch bugs before
runtime. Use Protocol for duck typing,
TypeVar for generics, `X | None` for optionals.
