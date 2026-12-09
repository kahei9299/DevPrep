## Approach

Backtracking: try every possible first partition that is a palindrome, then recurse on the remainder. Check palindromes by comparing characters from both ends.

## Complexity Analysis

- **Time Complexity:** O(n × 2^n) — 2^(n-1) ways to partition, palindrome check is O(n).
- **Space Complexity:** O(n) recursion depth.

## C++20 Implementation

```cpp
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<string>> partition(string s) {
        vector<vector<string>> result;
        vector<string> cur;
        int n = s.size();
        auto isPalin = [&](int l, int r) {
            while (l < r) { if (s[l++] != s[r--]) return false; }
            return true;
        };
        auto bt = [&](auto&& self, int start) -> void {
            if (start == n) { result.push_back(cur); return; }
            for (int end = start; end < n; end++) {
                if (isPalin(start, end)) {
                    cur.push_back(s.substr(start, end - start + 1));
                    self(self, end + 1);
                    cur.pop_back();
                }
            }
        };
        bt(bt, 0);
        return result;
    }
};
```

## Important Edge Cases

- Single character → always a palindrome.
- Entire string is a palindrome → one partition is the whole string.
- All characters identical → every partition is valid.
