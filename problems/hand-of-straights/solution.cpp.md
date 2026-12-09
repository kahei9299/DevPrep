## Approach

Sort the hand. Use a map to count occurrences. For each smallest remaining card, try to form a group of `groupSize` consecutive cards. If any card in the group is unavailable, return false.

## Complexity Analysis

- **Time Complexity:** O(n log n) for sorting.
- **Space Complexity:** O(n).

## C++20 Implementation

```cpp
#include <vector>
#include <map>
using namespace std;

class Solution {
public:
    bool isNStraightHand(vector<int>& hand, int groupSize) {
        if (hand.size() % groupSize != 0) return false;
        map<int, int> cnt;
        for (int c : hand) cnt[c]++;
        
        for (auto& [start, freq] : cnt) {
            if (freq == 0) continue;
            int need = freq;
            for (int i = 0; i < groupSize; i++) {
                if (cnt[start + i] < need) return false;
                cnt[start + i] -= need;
            }
        }
        return true;
    }
};
```

## Important Edge Cases

- Hand size not divisible by groupSize: false immediately.
- All same card: only works if groupSize is 1.
