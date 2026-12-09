## Approach

Use a sliding window / prefix sum approach. Track how many reachable positions exist in the window `[i - maxJump, i - minJump]`. A position is reachable if `s[i] == '0'` and there's at least one reachable position in that window.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(n).

## C++20 Implementation

```cpp
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    bool canReach(string s, int minJump, int maxJump) {
        int n = s.size();
        if (s[n - 1] != '0') return false;
        vector<bool> dp(n, false);
        dp[0] = true;
        int count = 0;
        for (int i = 1; i < n; i++) {
            if (i >= minJump) count += dp[i - minJump];
            if (i > maxJump) count -= dp[i - maxJump - 1];
            dp[i] = s[i] == '0' && count > 0;
        }
        return dp[n - 1];
    }
};
```

## Important Edge Cases

- Last character is '1': unreachable.
- minJump == maxJump: only one jump length allowed.
