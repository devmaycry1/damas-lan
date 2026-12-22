package com.damaslan.backend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;
import org.springframework.core.Ordered;

import java.util.concurrent.RejectedExecutionException;

@Configuration
@EnableAsync(order = Ordered.HIGHEST_PRECEDENCE)
public class AsyncConfig {

    @Bean(name = "dbWriteExecutor")
    public ThreadPoolTaskExecutor dbWriteExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(1);
        executor.setMaxPoolSize(1);
        executor.setQueueCapacity(500);
        executor.setThreadNamePrefix("db-write-");
        executor.setWaitForTasksToCompleteOnShutdown(true);
        executor.setAwaitTerminationSeconds(30);
        executor.setRejectedExecutionHandler((task, threadPoolExecutor) -> {
            if (threadPoolExecutor.isShutdown()) {
                throw new RejectedExecutionException("Database write executor is shutting down.");
            }
            try {
                threadPoolExecutor.getQueue().put(task);
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
                throw new RejectedExecutionException("Interrupted while queuing a database write.", ex);
            }
        });
        return executor;
    }
}
