## Approach

Use a stack. Push opening brackets. For closing brackets, check that the stack is non-empty and the top matches. At the end, the stack must be empty.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(n)

## C++20 Implementation

```cpp
#include <string>
#include <stack>
using namespace std;

class Solution {
public:
    bool isValid(string s) {
        stack<char> st;
        for (char c : s) {
            if (c == '(' || c == '{' || c == '[') {
                st.push(c);
            } else {
                if (st.empty()) return false;
                char top = st.top(); st.pop();
                if (c == ')' && top != '(') return false;
                if (c == '}' && top != '{') return false;
                if (c == ']' && top != '[') return false;
            }
        }
        return st.empty();
    }
};
```

## Important Edge Cases

- Empty string: valid
- Single bracket: invalid
- Nested brackets: handled by stack LIFO
