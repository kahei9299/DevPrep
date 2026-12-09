## Approach

Backtrack by building the string character by character. At each step, add `(` if fewer than n open parens used, and `)` if the count of close parens is less than open. When the string length reaches 2n, it's a valid combination.

## Complexity Analysis

- **Time Complexity:** O(4^n / √n) — the nth Catalan number.
- **Space Complexity:** O(n) recursion depth plus O(4^n / √n) for results.

## C++20 Implementation

```cpp
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    vector<string> generateParenthesis(int n) {
        vector<string> result;
        string cur;
        backtrack(result, cur, 0, 0, n);
        return result;
    }

    void backtrack(vector<string>& result, string& cur, int open, int close, int n) {
        if ((int)cur.size() == 2 * n) {
            result.push_back(cur);
            return;
        }
        if (open < n) {
            cur.push_back('(');
            backtrack(result, cur, open + 1, close, n);
            cur.pop_back();
        }
        if (close < open) {
            cur.push_back(')');
            backtrack(result, cur, open, close + 1, n);
            cur.pop_back();
        }
    }
};
```

## Important Edge Cases

- n = 0 — empty result or single empty string depending on judge.
- n = 1 — only `()`.
