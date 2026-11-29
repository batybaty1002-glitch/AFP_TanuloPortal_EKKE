using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TanuloPortal.Data;
using TanuloPortal.Extensions;
using TanuloPortal.Models;

namespace TanuloPortal.Controllers
{
    [Authorize]
    [Route("api/[controller]")]
    [ApiController]
    public class TasksController : ControllerBase
    {
        private readonly AppDbContext _context;

        public TasksController(AppDbContext context)
        {
            _context = context;
        }

        /// <summary>A bejelentkezett felhasználó feladatai: előbb a nyitottak, határidő szerint.</summary>
        [HttpGet]
        public async Task<ActionResult<IEnumerable<TaskItem>>> GetTasks()
        {
            var userId = User.GetUserId();

            return await _context.Tasks
                .AsNoTracking()
                .Where(t => t.UserId == userId)
                .OrderBy(t => t.Status == "completed")
                .ThenBy(t => t.DueDate == null)
                .ThenBy(t => t.DueDate)
                .ThenByDescending(t => t.Id)
                .ToListAsync();
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<TaskItem>> GetTask(int id)
        {
            var task = await FindOwnTaskAsync(id, tracking: false);
            if (task == null)
            {
                return NotFound(new { message = "A feladat nem található." });
            }

            return task;
        }

        [HttpPost]
        public async Task<ActionResult<TaskItem>> PostTask([FromBody] TaskInput input)
        {
            var task = new TaskItem { UserId = User.GetUserId() };
            Apply(task, input);

            _context.Tasks.Add(task);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetTask), new { id = task.Id }, task);
        }

        [HttpPut("{id:int}")]
        public async Task<IActionResult> PutTask(int id, [FromBody] TaskInput input)
        {
            var task = await FindOwnTaskAsync(id, tracking: true);
            if (task == null)
            {
                return NotFound(new { message = "A feladat nem található." });
            }

            Apply(task, input);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> DeleteTask(int id)
        {
            var task = await FindOwnTaskAsync(id, tracking: true);
            if (task == null)
            {
                return NotFound(new { message = "A feladat nem található." });
            }

            _context.Tasks.Remove(task);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        private Task<TaskItem?> FindOwnTaskAsync(int id, bool tracking)
        {
            var userId = User.GetUserId();
            var query = tracking ? _context.Tasks : _context.Tasks.AsNoTracking();
            return query.FirstOrDefaultAsync(t => t.Id == id && t.UserId == userId);
        }

        private static void Apply(TaskItem task, TaskInput input)
        {
            task.Title = input.Title.Trim();
            task.Description = input.Description?.Trim() ?? string.Empty;
            task.Status = string.IsNullOrWhiteSpace(input.Status) ? "planned" : input.Status;
            task.Priority = string.IsNullOrWhiteSpace(input.Priority) ? "Normal" : input.Priority;
            task.DueDate = input.DueDate?.Date;
        }
    }
}
