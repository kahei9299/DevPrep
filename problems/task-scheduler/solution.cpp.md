## Approach

Count character frequencies. The most frequent task determines the frame structure: (maxFreq - 1) intervals of length (n + 1), plus a final partial interval for all tasks sharing the max frequency. The answer is the maximum of this formula and the total number of tasks (when n is small enough that no idle slots are needed).

## Complexity Analysis

- **Time Complexity:** O(m), where m is the length of the tasks string.
- **Space Complexity:** O(1) — at most 26 frequency slots.

## C++20 Implementation

```cpp
#include <string>
#include <algorithm>
using namespace std;

class Solution {
public:
    int leastInterval(string tasks, int n) {
        int freq[26] = {};
        for (char c : tasks) freq[c - 'A']++;
        int maxF = *max_element(freq, freq + 26);
        int maxCount = 0;
        for (int f : freq) if (f == maxF) maxCount++;
        int slots = (maxF - 1) * (n + 1) + maxCount;
        return max(slots, (int)tasks.size());
    }
};
```

## Important Edge Cases

- n = 0 → no cooldown, answer equals tasks.size().
- All tasks identical → heavily constrained by cooldown.
- Many distinct tasks → idle slots may not be needed.
